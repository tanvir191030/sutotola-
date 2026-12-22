# 02 — Serverless Matchmaking Protocol

## 1. Design Goals & Guarantees

Matchmaking runs **100% serverlessly** over Supabase Realtime (`Presence` + `Broadcast`) with **zero database tables or server queues**:

1. **Zero Double-Matching**: Deterministic global canonical pairing combined with a strict lexicographical initiator invariant (`initiatorSessionId < responderSessionId`) and a single-slot client handshake lock (`lockedPeerId`) ensures a user never enters two rooms simultaneously.
2. **Zero Cross-Proposal Deadlock**: Because proposals are valid **only** when `fromSessionId < toSessionId`, two peers `A` and `B` can never simultaneously send competing proposals to each other.
3. **Cryptographically Enforced Match Filters**: Users choose between **"শুধু বুটেক্স ভেরিফায়েড"** (`verified_only`) and **"সবাই (গেস্টসহ)"** (`everyone`). Peers verify each other's Ed25519-signed `sessionTicket` in the browser using `NEXT_PUBLIC_SESSION_PUBLIC_KEY`, preventing Guests from spoofing Verified badges.
4. **Free-Tier Connection Efficiency**: Once a pair confirms connectivity inside `room_<id>`, both clients immediately `untrack()` from `butex-lobby`, eliminating unnecessary Presence diffs while chatting.

---

## 2. Channels & Payload Schemas

### 2.1 Lobby Channel (`butex-lobby`)
- **Mode**: Supabase Realtime `Presence` (keyed by `sessionId`) + `Broadcast` (`self: false`) for initial `MATCH_PROPOSE` / `MATCH_BUSY` signaling.
- **Presence State Schema**:

```ts
export type UserTier = 'verified' | 'guest';
export type MatchFilter = 'verified_only' | 'everyone';

export interface LobbyPresencePayload {
  sessionId: string;        // Ephemeral UUIDv4 generated per tab session
  ticket: string;           // Ed25519 JWS signed by /api/session/init: { sid, tier, exp }
  tier: UserTier;           // Must match verified ticket.tier
  filter: MatchFilter;      // Guests are restricted to 'everyone'
  status: 'searching' | 'handshaking';
  joinedBucket: number;     // Math.floor(Date.now() / 5000) for coarse FIFO fairness
  recentSkips: string[];    // Up to 3 recently skipped sessionIds (30s local TTL)
}
```

### 2.2 Private Room Channel (`room_<uuid>`)
- **Mode**: Supabase Realtime `Broadcast` (`{ self: false, ack: true }`). No Presence needed inside 1:1 rooms.
- **Room Event Union**:

```ts
export type RoomBroadcastEvent =
  | {
      type: 'ROOM_ACCEPT';
      roomId: string;
      from: string;
      to: string;
      ticket: string;
      peerReportToken: string; // AES-256-GCM opaque token for /api/moderation/report
    }
  | {
      type: 'ROOM_CONFIRM';
      roomId: string;
      from: string;
      to: string;
      peerReportToken: string;
    }
  | {
      type: 'CHAT_MSG';
      id: string;              // Message UUIDv4
      text: string;            // 1..300 chars, plain text only
      ts: number;
    }
  | { type: 'TYPING'; isTyping: boolean }
  | { type: 'HEARTBEAT'; ts: number }
  | { type: 'PEER_LEFT'; reason: 'skip' | 'exit' };
```

---

## 3. Bidirectional Filter & Ticket Verification Rules

Before considering any peer `P` from `butex-lobby` Presence, client `M` runs `isEligiblePair(M, P)`:

1. **Identity & Expiry**: Verify Ed25519 signature on `P.ticket` using Web Crypto (`crypto.subtle.verify`). Require `ticket.sid === P.sessionId`, `ticket.tier === P.tier`, and `ticket.exp > Date.now()`.
2. **Guest Filter Enforcement**: If `P.tier === 'guest'` and `P.filter === 'verified_only'`, reject `P` (Guests are not allowed to request Verified-only matches, even via tampered DevTools scripts).
3. **Bidirectional Filter Matrix**:

| User A (`tier` / `filter`) | User B (`tier` / `filter`) | Compatible? | Reason |
| :--- | :--- | :---: | :--- |
| `verified` / `verified_only` | `verified` / `verified_only` | Yes | Both are BUTEX Verified |
| `verified` / `verified_only` | `verified` / `everyone` | Yes | User B is BUTEX Verified (satisfies A) |
| `verified` / `verified_only` | `guest` / `everyone` | **No** | User B is Guest (violates A's filter) |
| `verified` / `everyone` | `guest` / `everyone` | Yes | Both allow everyone |
| `guest` / `everyone` | `guest` / `everyone` | Yes | Both allow everyone |

4. **Skip Cooldown**: Reject if `P.sessionId` is in `M.recentSkips` or `M.sessionId` is in `P.recentSkips` (unless `M` has been searching continuously for `> 15s` with zero other compatible peers).

---

## 4. Deterministic Canonical Pairing & Tie-Breaking Algorithm

Whenever `butex-lobby` emits a `sync` event (debounced by `120ms` to coalesce rapid join bursts), every client in `LOBBY_SEARCHING` state executes the **identical deterministic pure function** over the Presence snapshot:

```ts
export function findCanonicalMatch(
  myId: string,
  snapshot: LobbyPresencePayload[]
): { peer: LobbyPresencePayload; role: 'initiator' | 'responder' } | null {
  // 1. Keep only valid 'searching' entries and sort deterministically across all clients
  const pool = snapshot
    .filter((p) => p.status === 'searching' && verifyTicketSyncOrCached(p))
    .sort((a, b) =>
      a.joinedBucket !== b.joinedBucket
        ? a.joinedBucket - b.joinedBucket
        : a.sessionId.localeCompare(b.sessionId)
    );

  // 2. Greedy canonical pairing across the globally sorted pool
  const matched = new Set<string>();

  for (let i = 0; i < pool.length; i++) {
    const a = pool[i];
    if (matched.has(a.sessionId)) continue;

    for (let j = i + 1; j < pool.length; j++) {
      const b = pool[j];
      if (matched.has(b.sessionId)) continue;
      if (!isCompatible(a, b)) continue;

      matched.add(a.sessionId);
      matched.add(b.sessionId);

      // Check if our session is part of this canonical pair
      if (a.sessionId === myId || b.sessionId === myId) {
        const peer = a.sessionId === myId ? b : a;
        // STRICT DETERMINISTIC TIE-BREAKER: lexicographically smaller sessionId ALWAYS initiates
        const role = myId.localeCompare(peer.sessionId) < 0 ? 'initiator' : 'responder';
        return { peer, role };
      }
      break;
    }
  }
  return null;
}
```

### Why This Eliminates Race Conditions
- Suppose users `111`, `222`, and `333` join in the same bucket. Every client computes pair `(111, 222)` and leaves `333` waiting for the next arrival.
- User `222` sees it is paired with `111` as **`responder`** (`"111" < "222"`), so `222` **does not** propose to `333` even though `"222" < "333"`.
- Only `111` (`initiator`) creates `room_<uuid>` and sends `MATCH_PROPOSE` to `222`.

---

## 5. Three-Way Handshake Sequence & Split-Brain Recovery

Even under temporary network jitter (where two clients momentarily hold slightly different Presence snapshots), the **Single-Slot Handshake Mutex** guarantees safety:

```mermaid
sequenceDiagram
    participant A as User A (sessionId: "1a9...")<br/>Initiator (A < B)
    participant Lobby as Supabase Channel<br/>butex-lobby
    participant Room as Supabase Channel<br/>room_<uuid>
    participant B as User B (sessionId: "8f2...")<br/>Responder (A < B)

    A->>Lobby: track({ status: 'searching', ... })
    B->>Lobby: track({ status: 'searching', ... })
    Lobby-->>A: presence sync -> canonical pair (A, B), role = initiator
    Lobby-->>B: presence sync -> canonical pair (A, B), role = responder

    Note over A: Lock mutex: lockedPeerId = B<br/>Generate roomId = room_<uuid>
    A->>Lobby: track({ status: 'handshaking' })
    A->>Room: subscribe(room_<uuid>) -> SUBSCRIBED
    A->>Lobby: broadcast MATCH_PROPOSE { roomId, from: A, to: B, ticket: ticketA }

    Note over B: Verify A < B, ticketA valid,<br/>and lockedPeerId is null (or A)
    B->>Lobby: track({ status: 'handshaking' })
    B->>Room: subscribe(room_<uuid>) -> SUBSCRIBED
    B->>Room: broadcast ROOM_ACCEPT { roomId, from: B, to: A, ticket: ticketB, peerReportToken: tokenB }

    Note over A: Verify ticketB
    A->>Room: broadcast ROOM_CONFIRM { roomId, from: A, to: B, peerReportToken: tokenA }
    A->>Lobby: untrack() & unsubscribe(butex-lobby)
    B->>Lobby: untrack() & unsubscribe(butex-lobby)
    Note over A,B: State = IN_ROOM (100% Ephemeral P2P Broadcast)
```

### Edge-Case Safeguards
1. **Busy Collision (`MATCH_BUSY`)**: If `B` is already locked in a handshake (`lockedPeerId = X` where `X !== A`), `B` immediately broadcasts `MATCH_BUSY { from: B, to: A }` on `butex-lobby`. `A` releases `lockedPeerId`, adds `B` to a `1500ms` soft-backoff list, and re-runs `findCanonicalMatch`.
2. **Handshake Timeout (`2,500 ms`)**: If `A` does not receive `ROOM_ACCEPT` (or `B` does not receive `ROOM_CONFIRM`) within `2,500 ms`, the client unsubscribes from `room_<uuid>`, places the unresponsive `sessionId` in a `5,000 ms` dead-peer backoff, resets `lockedPeerId = null`, re-tracks `status: 'searching'`, and resumes matching.
3. **Skip / Next Stranger (`"পরবর্তী"`)**:
   - Sends `PEER_LEFT { reason: 'skip' }` on `room_<uuid>` and unsubscribes from `room_<uuid>`.
   - Pushes the former peer's `sessionId` into `recentSkips` (30-second TTL, max 3 entries).
   - Clears in-memory message array (`messages = []`) and re-joins `butex-lobby` with `status: 'searching'`.
4. **Abrupt Disconnect Detection**:
   - Browser `pagehide` / `visibilitychange` (tab closed) triggers synchronous best-effort `PEER_LEFT { reason: 'exit' }`.
   - Each room peer sends a lightweight `HEARTBEAT` every `10s`. If `25s` elapse without any broadcast packet from the peer, the client closes the dead room and displays `"অপরিচিত ব্যক্তি বিচ্ছিন্ন হয়েছেন"` (Stranger disconnected).
