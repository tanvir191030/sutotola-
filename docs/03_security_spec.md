# 03 — Security, Content Filtering & Moderation Specification

## 1. Defense-in-Depth Architecture

Because chat messages never pass through a database or message-relay server, content safety uses a **Dual-Sided + Cryptographic Enforcement** model:

1. **Sender Guard (Pre-Flight)**: Every outgoing message runs synchronously through the Anti-Spam, Phone Blocker, Social Media Blocker, and Profanity Engine **before** `channel.send()` is invoked. Violations are blocked locally; profanity/harassment violations immediately invoke `POST /api/moderation/strike`.
2. **Receiver Guard (Zero-Trust Inbound)**: Because a malicious user could tamper with client JavaScript in DevTools, the **receiving client** re-runs the exact same validation pipeline (rate check, 300-char cap, phone blocker, social blocker, profanity filter) on every incoming `CHAT_MSG` payload **before** appending to React state. Malformed or policy-violating packets from tampered clients are silently dropped (and can auto-trigger a peer report).
3. **Server-Enforced Device Bans**: Next.js API routes compute salted SHA-256 device hashes (`visitorId + IP + salt`) and execute atomic `SECURITY DEFINER` RPCs on `public.banned_devices`.

---

## 2. Phone Number Blocker (`src/lib/security/phoneFilter.ts`)

Blocks sharing of Bangladeshi (`013`–`019`, `+880`) and international phone numbers across digits, separators, leetspeak, and spelled-out words.

### 2.1 Digit & Word Normalization Table

| Input Category | Tokens Mapped to Canonical Digits `0`–`9` |
| :--- | :--- |
| **ASCII & Fullwidth Digits** | `0-9`, `０-９`, Unicode mathematical digit blocks (via `.normalize('NFKC')`) |
| **Bangla Digits** | `০`→`0`, `১`→`1`, `২`→`2`, `৩`→`3`, `৪`→`4`, `৫`→`5`, `৬`→`6`, `৭`→`7`, `৮`→`8`, `৯`→`9` |
| **Letter Lookalikes (in numeric context)** | `o`/`O`→`0`, `l`/`I`→`1`, `B`→`8`, `S`→`5` (when adjacent to ≥3 digits, e.g., `O1712...`) |
| **English Number Words** | `zero`/`oh`→`0`, `one`→`1`, `two`→`2`, `three`→`3`, `four`→`4`, `five`→`5`, `six`→`6`, `seven`→`7`, `eight`→`8`, `nine`→`9` |
| **Bangla Script Number Words** | `শূন্য`/`শুন্য`→`0`, `এক`→`1`, `দুই`→`2`, `তিন`→`3`, `চার`→`4`, `পাঁচ`/`পাচ`→`5`, `ছয়`/`ছয়`→`6`, `সাত`→`7`, `আট`→`8`, `নয়`/`নয়`→`9` |
| **Banglish Number Words** | `shunno`/`sunno`→`0`, `ek`/`ak`→`1`, `dui`→`2`, `tin`/`teen`→`3`, `char`→`4`, `pach`/`panch`→`5`, `choy`/`chhoy`→`6`, `shat`/`sat`→`7`, `aat`/`at`→`8`, `noy`→`9` |
| **Multipliers** | `double <d>` / `ডাবল <d>` → `<d><d>`; `triple <d>` / `ট্রিপল <d>` → `<d><d><d>` |

### 2.2 Detection Rules & Multi-Message Split Guard
1. **Separator Stripping**: Strip spaces, hyphens (`-`), dots (`.`), underscores (`_`), slashes (`/`), commas, parentheses, plus signs, and zero-width characters (`\u200B-\u200F\uFEFF`) between resolved digit tokens.
2. **Single-Message Block Triggers**:
   - **BD Mobile Prefix Match**: `/(?:88)?01[3-9]\d{4,8}/` (catches full 11-digit BD numbers and 7+ digit partial prefixes like `"0171234"`).
   - **Generic Long Digit Sequence**: `/\d{7,}/` anywhere in the resolved digit stream.
   - **Word-Number Sequence**: `>= 5` number words in a single message (e.g., `"শূন্য এক সাত এক দুই"` or `"zero one seven double five"`).
3. **Rolling 3-Message Split Guard**: Maintain a ring buffer of the last 2 messages in the current room. Concatenate their extracted digit streams with the candidate message; block if the combined 3-message window forms `/(?:88)?01[3-9]\d{8}/` or `>= 10` cumulative digits (defeats splitting `"01712"` then `"345678"` across consecutive messages).
4. **Campus False-Positive Allow-Cases**: Short numbers (`<= 4` digits) without BD mobile prefixes pass cleanly—allowing `"আমি ৪৯ ব্যাচ"`, `"সকাল ১০:৩০ এ ক্লাস"`, `"সিজিপিএ ৩.৬৫"`, `"রুম ৩০৪"`.

---

## 3. Social Media & External Handle Blocker (`src/lib/security/socialFilter.ts`)

Blocks off-platform migration attempts across all major networks, shortlinks, `@handles`, URLs, and contextual solicitation phrases.

### 3.1 Platform & Link Signatures (Checked on Raw + De-obfuscated Text)

| Category | Blocked Keywords, Domains & Patterns (English / Bangla / Banglish) |
| :--- | :--- |
| **Facebook / Messenger** | `facebook`, `fb`, `fbook`, `fb.com`, `fb.me`, `m.me`, `messenger`, `ফেসবুক`, `ফেইসবুক`, `এফবি`, `মেসেঞ্জার` |
| **Instagram** | `instagram`, `insta`, `instagr.am`, `\big\b`, `ইনস্টাগ্রাম`, `ইনস্টা`, `ইন্সটা` |
| **Snapchat** | `snapchat`, `snap`, `স্ন্যাপচ্যাট`, `স্ন্যাপ` |
| **WhatsApp** | `whatsapp`, `wa.me`, `wapp`, `\bwp\b`, `হোয়াটসঅ্যাপ`, `হোয়াটসঅ্যাপ` |
| **Telegram** | `telegram`, `t.me`, `\btg\b`, `টেলিগ্রাম`, `টেলি` |
| **Discord** | `discord`, `discord.gg`, `ডিসকর্ড` |
| **TikTok & Others** | `tiktok`, `টিকটক`, `imo`, `ইমো`, `linkedin`, `wechat`, `viber`, `signal` |
| **`@Handles` & Emails** | `/@[a-z0-9._-]{2,}/i`, `/[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i`, `at the rate`, `অ্যাট` |
| **Generic URLs** | `/https?:\/\//i`, `/\bwww\./i`, `/\b[a-z0-9-]+\.(com|me|gg|net|org|io|bd|xyz|app|link)\b/i` |

### 3.2 Contextual Contact-Sharing Phrases
Blocked via phrase-level regexes across English, Banglish, and Bangla:
- **English**: `\b(add|dm|pm|inbox|knock|text|ping|find|search)\s+me\b`, `\bmy\s+(id|user|username|handle|acc|account|link|num|number|profile)\b`, `\bdrop\s+your\s+(id|insta|fb|snap|number)\b`
- **Banglish**: `\b(id|number|num|link|insta|fb|wp|tg|snap)\s*(dao|de|den|dio|diba|pathao)\b`, `\b(inbox|knock|add|dm|search)\s*(koro|kor|koren|dio|dao)\b`, `\bamar\s+(id|naam|name)\s+search\b`
- **Bangla**: `(আইডি|নাম্বার|নম্বর|লিংক|ইউজারনেম)\s*(দাও|দেন|দে|দিও|পাঠাও)`, `(ইনবক্স|নক|অ্যাড|মেসেজ|সার্চ)\s*(করো|কর|করেন|দাও|দিও)`

*(Note: Non-actionable rejections stop the message locally with a gentle Bengali notice—no ban strike is issued for accidental social keyword mentions.)*

---

## 4. Profanity & Abuse Engine (`src/lib/security/profanityEngine.ts`)

### 4.1 Multi-Stage String Normalization (`normalizeText`)
To defeat evasion tricks like `b.a.l`, `b a l`, `baaaal`, `f*u*c*k`, `চো_দা`, or zero-width joiners:

```ts
export function normalizeForProfanity(raw: string): {
  tokens: string[];        // Word-level normalized tokens (prevents Scunthorpe false positives)
  collapsedJoined: string; // Collapsed single-char spaced runs (catches "b a l", "f u c k")
} {
  // 1. NFKC + remove zero-width / bidi control chars
  let s = raw.normalize('NFKC').replace(/[\u200B-\u200F\u202A-\u202E\uFEFF]/g, '').toLowerCase();

  // 2. Leetspeak & symbol folding (for Latin runs)
  s = s
    .replace(/@/g, 'a').replace(/4/g, 'a')
    .replace(/\$/g, 's').replace(/5/g, 's')
    .replace(/0/g, 'o').replace(/1|!/g, 'i')
    .replace(/3/g, 'e');

  // 3. Bangla phonetic equivalence folding
  s = s
    .replace(/ঁ/g, '')
    .replace(/[ড়ঢ়]/g, 'র')
    .replace(/য়/g, 'য়')
    .replace(/ণ/g, 'ন')
    .replace(/[শষ]/g, 'স')
    .replace(/ী/g, 'ই')
    .replace(/ূ/g, 'উ');

  // 4. Strip intra-word punctuation/symbols (b.a.l -> bal, f*ck -> fck)
  const strippedIntra = s.replace(/([^\s])[._\-*+|~`'"/\\]+(?=[^\s])/g, '$1');

  // 5. Collapse single-character spaced sequences ("b a l" -> "bal") without merging normal words
  const singleCharJoined = strippedIntra.replace(
    /\b([a-z\u0980-\u09FF])(?:\s+([a-z\u0980-\u09FF])){2,}\b/g,
    (match) => match.replace(/\s+/g, '')
  );

  // 6. Collapse repeated letters (baaaal -> bal)
  const squashed = singleCharJoined.replace(/(.)\1+/gu, '$1');

  const tokens = squashed
    .split(/[^\p{L}\p{M}\p{N}]+/u)
    .filter(Boolean);

  return { tokens, collapsedJoined: squashed.replace(/[^\p{L}\p{M}]+/gu, '') };
}
```

### 4.2 Campus Safe-Word Allowlist (Anti-Scunthorpe Protection)
Before matching normalized tokens, known BUTEX & conversational words are stripped/exempted so legitimate words are never flagged after vowel/repeat squashing:
- **Banglish/Bangla Conversational**: `bhalo`, `valo`, `balobasha`, `bhalobasha`, `khabar`, `abal` *(NOT exempted)*, `balish` (pillow), `balতি/balti`, `global`, `football`, `ball`, `class`, `analysis`, `pass`, `assemble`, `yarn`, `fabric`, `butex`.

### 4.3 Two-Tier Lexicon & Strike Escalation Policy

| Severity Tier | Covered Categories (Bangla + Banglish + English) | Action on Detection |
| :--- | :--- | :--- |
| **Tier 1: `mild`** | Common Bangla/Banglish/English vulgarities, casual curses, derogatory campus slang, insults | **Message Blocked** + `POST /api/moderation/strike { severity: 'mild' }`:<br/>• **Strike 1**: Warning `১/২`<br/>• **Strike 2**: Final Warning `২/২`<br/>• **Strike 3**: **Auto 24h Device Ban** (`temp_24h`; escalates to `permanent` if prior ban exists) |
| **Tier 2: `severe`** | Non-consensual sexual harassment, rape/violence threats, blackmail/doxxing threats, extreme slurs | **Message Blocked** + `POST /api/moderation/strike { severity: 'severe' }` -> **Instant Permanent Device Ban** (`permanent`) + immediate WebSocket termination |

---

## 5. Device Ban & 3-Unique-Reporter API Specification

### 5.1 Salted Device Hash Formula
Computed exclusively on the server (Next.js Route Handlers):

```ts
import crypto from 'node:crypto';

export function computeDeviceHash(visitorId: string, rawIp: string): string {
  const ip = normalizeIp(rawIp); // IPv4 exact; IPv6 canonical first 4 hextets (/64 subnet)
  const salt = process.env.DEVICE_HASH_SALT!;
  return crypto
    .createHash('sha256')
    .update(`${visitorId.trim()}:${ip}:${salt}`, 'utf8')
    .digest('hex'); // 64-char hex -> matches banned_devices.device_hash CHAR(64)
}
```
*IPv6 `/64` prefix normalization prevents trivial ban evasion on BD mobile networks (Grameenphone, Robi, Banglalink) that rotate IPv6 interface identifiers.*

### 5.2 Moderation API Endpoints

#### A. `POST /api/session/init`
- **Body**: `{ visitorId: string, verifiedBadgeToken?: string }`
- **Flow**: Computes `deviceHash` -> runs `supabaseAdmin.rpc('check_device_ban', { p_device_hash: deviceHash })`.
- **Responses**:
  - `200 OK`: `{ sessionId, sessionTicket, peerReportToken, tier, strikeCount }`
  - `403 Forbidden`: `{ isBanned: true, banType: 'temp_24h' | 'permanent', bannedUntil: string | null }`

#### B. `POST /api/moderation/strike`
- **Body**: `{ visitorId: string, sessionTicket: string, severity: 'mild' | 'severe' }`
- **Flow**: Verifies `sessionTicket` signature -> computes `deviceHash` -> invokes `supabaseAdmin.rpc('record_moderation_strike', { p_device_hash: deviceHash, p_severity: severity })`.
- **Response (`200 OK`)**: `{ isBanned: boolean, banType: string, bannedUntil: string | null, strikeCount: number }`

#### C. `POST /api/moderation/report` (3-Unique-Reporter Auto-Ban)
- **Body**: `{ visitorId: string, sessionTicket: string, peerReportToken: string, reason: 'harassment' | 'spam' | 'contact' | 'other' }`
- **Flow**:
  1. Verifies reporter's `sessionTicket` and checks reporter is not currently banned (`check_device_ban(reporterHash)`).
  2. Decrypts AES-256-GCM `peerReportToken` with `REPORT_ENCRYPTION_KEY` -> extracts `{ targetHash, exp }`. Rejects expired (`exp < now`) or tampered ciphertexts (`400`).
  3. Rejects if `targetHash === reporterHash` (`400`).
  4. Invokes `supabaseAdmin.rpc('record_unique_report', { p_target_hash: targetHash, p_reporter_hash: reporterHash })`:
     - Appends `reporterHash` to `banned_devices.reporter_hashes` if not already present within the rolling 24h window.
     - When `cardinality(reporter_hashes) >= 3`, atomically transitions `targetHash` to `ban_type = 'temp_24h'` (`banned_until = NOW() + INTERVAL '24 hours'`, or `'permanent'` if `ban_count >= 2`).
- **Response (`200 OK`)**: `{ ok: true }` *(uniform response prevents attackers from probing a peer's report count).*

---

## 6. Anti-Spam & Strictly Text-Only Controls

| Control | Sender Enforcement | Receiver Enforcement |
| :--- | :--- | :--- |
| **Rate Limit (Max 1 msg/sec)** | Send button cooldown & handler lock (`Date.now() - lastSentAt >= 1000ms`); rapid Enter presses show subtle Bengali toast | Incoming `CHAT_MSG` arriving `< 900ms` after previous message from peer is silently dropped |
| **Max 300 Characters** | `<textarea maxLength={300}>` + live Bengali digit counter (`০/৩০০` → `৩০০/৩০০`); `[...text.trim()].length` check (`1..300`) | Drops any incoming `CHAT_MSG` where `typeof text !== 'string'` or `[...text].length > 300` or `text.trim().length === 0` |
| **Duplicate Flood Guard** | Blocks sending identical normalized text 3 times in a row | Drops 3rd+ consecutive identical message |
| **Strictly Text-Only** | No file inputs, no media upload endpoints, no Supabase Storage buckets; `onPaste` strips rich HTML/images and inserts plain text only | Rendered strictly as escaped React text (`{msg.text}`) with **zero** `dangerouslySetInnerHTML`, Markdown parsers, or auto-linked URLs |
