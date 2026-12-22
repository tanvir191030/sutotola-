# 01 — System Architecture Blueprint

## 1. Architectural Core & Zero-Storage Privacy Guarantee

**BUTEX Chat** is a 100% Bengali-interface, ephemeral anonymous campus chat web application for **Bangladesh University of Textiles (BUTEX)** students, inspired by the calm, atmospheric aesthetic of `badamtola.boraq.io` and `twostrangers.bd`.

### Hard Invariants
1. **Zero Chat Persistence**: Chat messages, typing states, lobby queues, and session metadata are **never** written to PostgreSQL, Redis, object storage, or server logs. All real-time communication flows exclusively over **Supabase Realtime WebSockets** (`Presence` + `Broadcast`) and lives only in client volatile memory (React state).
2. **Zero User Account Tables**: No `users`, `profiles`, `rooms`, or `messages` tables exist. Institutional `@butex.edu.bd` verification uses stateless HMAC-signed OTP challenges and client-held Ed25519-signed verification badges containing **no email or student ID**.
3. **Single-Table Database**: PostgreSQL holds **only one lightweight table**—`public.banned_devices`—storing salted SHA-256 device hashes (`visitorId + IP + salt`) for 24-hour and permanent moderation bans.

---

## 2. Topology & Data Flow

```mermaid
flowchart LR
    subgraph Client["Browser Client (Next.js App Router)"]
        UI["100% Bengali Glassmorphic UI\n+ Animated BUTEX Campus SVG"]
        Guard["Client Guard\n(Phone/Social/Profanity/Rate Filter)"]
        RT["Supabase Realtime Client\n(WebSocket)"]
    end

    subgraph Vercel["Vercel Free Tier (Serverless / Edge)"]
        InitAPI["POST /api/session/init\n(Ban Check + Ed25519 Ticket)"]
        OTPAPI["POST /api/verify/otp\n(Stateless @butex.edu.bd OTP)"]
        ModAPI["POST /api/moderation/strike\nPOST /api/moderation/report"]
    end

    subgraph Supabase["Supabase Free Tier"]
        Lobby["Realtime Presence\nchannel: butex-lobby"]
        Room["Realtime Broadcast\nchannel: room_<id>"]
        DB[("PostgreSQL\nONLY table: banned_devices")]
    end

    UI --> InitAPI
    UI --> OTPAPI
    UI --> Guard
    Guard -->|Blocked / 3rd Strike| ModAPI
    UI -->|Report Peer Token| ModAPI
    InitAPI -->|service_role RPC| DB
    ModAPI -->|service_role RPC| DB
    Guard -->|Clean Text <= 300 chars| RT
    RT <-->|Matchmaking State| Lobby
    RT <-->|Ephemeral P2P Relay| Room
```

---

## 3. Stack & Free-Tier Capacity Budget

| Layer | Technology | Free-Tier Quota | Architectural Optimization |
| :--- | :--- | :--- | :--- |
| **Frontend & API** | Next.js 15 (App Router, TypeScript, Tailwind CSS) on **Vercel Hobby** | 100 GB bandwidth, 100k serverless invocations/mo | Zero API calls during chat! Server routes are invoked **only** at session init, OTP verification, strike logging, or peer reporting. |
| **Realtime Bus** | **Supabase Realtime** (Presence + Broadcast) | 200 concurrent WS connections, 2M messages/mo | **Single multiplexed WebSocket** per active tab; auto-leave `butex-lobby` immediately once `room_<id>` connects (halving Presence churn); idle tabs auto-disconnect after 5 min of inactivity. |
| **Database** | **Supabase Postgres** | 500 MB storage | Only `banned_devices` (~180 bytes/row -> supports >2,000,000 rows in <400 MB). Direct client RLS access is completely revoked. |
| **Fingerprinting** | `@fingerprintjs/fingerprintjs` (OSS client agent) | Unlimited (client-side) | Combined server-side with `x-forwarded-for` IP and secret `DEVICE_HASH_SALT` via SHA-256. |
| **Email OTP** | Resend Free Tier / Campus SMTP | 3,000 emails/mo (100/day) | Verified badge persists in `localStorage` for 30 days via signed token, requiring only 1 OTP/month per student. |

---

## 4. Stateless Verification & Session Ticket Cryptography

To support **"শুধু বুটেক্স ভেরিফায়েড" (Only BUTEX Verified)** vs **"সবাই (গেস্টসহ)" (Everyone including Guests)** without a users table or spoofable client flags:

1. **Optional `@butex.edu.bd` OTP Flow (Zero PII Stored)**:
   - `POST /api/verify/send-otp`: Accepts `email` matching `/^[a-z0-9._%+-]+@([a-z0-9-]+\.)?butex\.edu\.bd$/i`. Generates a 6-digit OTP, sends it via transactional email, and returns a stateless `challengeToken = HMAC_SHA256(OTP_SECRET, lower(email) + ":" + otp + ":" + exp)` + `exp`. The email is never written to disk or DB.
   - `POST /api/verify/confirm-otp`: Recomputes the HMAC. On match, returns a 30-day **`verifiedBadgeToken`** signed with the server's Ed25519 private key containing **only** `{ typ: "butex_badge", tier: "verified", exp }` (zero email/ID inside). Stored in `localStorage`.
2. **Session Initialization (`POST /api/session/init`)**:
   - Receives `{ visitorId, verifiedBadgeToken? }`.
   - Extracts client IP (`x-vercel-forwarded-for` / `x-real-ip`), computes `deviceHash = SHA256(visitorId + ":" + ip + ":" + DEVICE_HASH_SALT)`, and executes `check_device_ban(deviceHash)` against `public.banned_devices`.
   - If banned, returns `403` with `{ banType, bannedUntil }` in Bengali UI state.
   - If clean, issues two cryptographic artifacts for the ephemeral session (`sessionId = crypto.randomUUID()`):
     - **`sessionTicket`** (Ed25519-signed JWS): `{ sid: sessionId, tier: "verified" | "guest", exp }` — broadcast in `butex-lobby` Presence and verified client-side via Web Crypto (`NEXT_PUBLIC_SESSION_PUBLIC_KEY`) so Guests cannot spoof Verified status.
     - **`peerReportToken`** (AES-256-GCM encrypted blob with random 96-bit IV): `Encrypt(REPORT_KEY, { targetHash: deviceHash, sid: sessionId, exp })` — exchanged upon joining `room_<id>`. Allows a peer to report abusive users to `/api/moderation/report` **without ever exposing `deviceHash` or IP to the peer**.

---

## 5. Planned Next.js App Router Structure

```text
butex-chat/
├── docs/                                  # Architectural blueprints (Phase 0)
├── supabase/
│   └── migrations/
│       └── 001_banned_devices.sql         # Single-table schema & atomic moderation RPCs
├── src/
│   ├── app/
│   │   ├── layout.tsx                     # Hind Siliguri font + ThemeProvider + metadata (bn-BD)
│   │   ├── page.tsx                       # Landing + Campus SVG Hero + Lobby / Chat Shell
│   │   └── api/
│   │       ├── session/init/route.ts      # Ban check + Ed25519 sessionTicket + peerReportToken
│   │       ├── verify/send-otp/route.ts   # Stateless @butex.edu.bd OTP sender
│   │       ├── verify/confirm-otp/route.ts# Stateless OTP verifier -> 30d verifiedBadgeToken
│   │       └── moderation/
│   │           ├── strike/route.ts        # Auto-strike / instant-ban handler
│   │           └── report/route.ts        # 3-unique-reporter auto-ban handler
│   ├── components/
│   │   ├── campus/ButexCampusScene.tsx    # Layered animated Day/Night SVG of BUTEX campus
│   │   ├── lobby/MatchFilterCard.tsx      # Verified vs Guest filter + entry CTA
│   │   └── chat/                          # Ephemeral chat window, background switcher, modals
│   └── lib/
│       ├── realtime/matchmaker.ts         # Deterministic Presence + Broadcast state machine
│       ├── security/                      # Phone, social, profanity normalizer & rate limiter
│       ├── crypto/tickets.ts              # Ed25519 JWS & AES-256-GCM token helpers
│       └── supabase/                      # Browser Realtime client & server service_role client
```

---

## 6. Environment Variables

```env
# Public (Safe for Browser)
NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon-jwt-realtime-only>
NEXT_PUBLIC_SESSION_PUBLIC_KEY=<base64url-ed25519-public-key>

# Server-Only Secrets (Vercel Encrypted Env)
SUPABASE_SERVICE_ROLE_KEY=<service-role-jwt>
DEVICE_HASH_SALT=<64-byte-random-hex-salt>
SESSION_PRIVATE_KEY=<base64url-ed25519-private-key>
REPORT_ENCRYPTION_KEY=<32-byte-hex-aes-256-gcm-key>
OTP_HMAC_SECRET=<64-byte-random-hex-secret>
RESEND_API_KEY=<resend-api-key-for-butex-edu-bd-otp>
```

---

## 7. Exact SQL Migration (`supabase/migrations/001_banned_devices.sql`)

The authoritative database migration lives at `supabase/migrations/001_banned_devices.sql`:

```sql
CREATE TABLE IF NOT EXISTS public.banned_devices (
    device_hash      CHAR(64)    PRIMARY KEY CHECK (device_hash ~ '^[0-9a-f]{64}$'),
    ban_type         TEXT        NOT NULL DEFAULT 'none'
                                 CHECK (ban_type IN ('none', 'temp_24h', 'permanent')),
    ban_reason       TEXT        DEFAULT NULL
                                 CHECK (
                                     ban_reason IS NULL OR ban_reason IN (
                                         'mild_profanity_3_strikes',
                                         'severe_harassment',
                                         'community_reports_3x',
                                         'manual_admin'
                                     )
                                 ),
    strike_count     SMALLINT    NOT NULL DEFAULT 0 CHECK (strike_count >= 0),
    ban_count        SMALLINT    NOT NULL DEFAULT 0 CHECK (ban_count >= 0),
    reporter_hashes  TEXT[]      NOT NULL DEFAULT '{}',
    last_report_at   TIMESTAMPTZ DEFAULT NULL,
    banned_until     TIMESTAMPTZ DEFAULT NULL,
    created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_banned_devices_active
    ON public.banned_devices (ban_type, banned_until)
    WHERE ban_type <> 'none';

ALTER TABLE public.banned_devices ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.banned_devices FROM PUBLIC, anon, authenticated;
GRANT ALL ON TABLE public.banned_devices TO service_role;
```

*(See `supabase/migrations/001_banned_devices.sql` for the complete trigger and atomic `check_device_ban`, `record_moderation_strike`, and `record_unique_report` `SECURITY DEFINER` stored procedures.)*
