import type { RealtimeChannel, SupabaseClient } from '@supabase/supabase-js';

/**
 * Zero-DB Serverless Realtime Matchmaking Engine (`lib/matchmaking.ts`)
 *
 * Uses ONLY Supabase Realtime:
 * - Presence + Signaling Broadcast on `butex-lobby`
 * - Private 1:1 Broadcast channel `room_<uuid>`
 *
 * Supports:
 * - Deterministic zero-deadlock matchmaking with bidirectional verified filter & mood matching
 * - Refresh-safe room rejoin (`ROOM_REJOIN` / `ROOM_REJOIN_ACK`)
 * - Signed verified session ticket exchange (anti-spoofing)
 * - Chat messages with reply quotes, read receipts (`MSG_SEEN`), emoji reactions (`MSG_REACT`),
 *   typing indicators (`TYPING`), and real-time mini-games (`GAME_EVENT`)
 */

export const LOBBY_CHANNEL_NAME = 'butex-lobby';

export type UserBadge = 'verified' | 'guest';
export type FilterPreference = 'verified_only' | 'everyone';
export type ChatMood = 'any' | 'tong' | 'field' | 'lab';
export type LobbyUserStatus = 'idle' | 'searching' | 'handshaking' | 'chatting';

export interface LobbyPresenceUser {
  sessionId: string;
  badge: UserBadge;
  filterPreference: FilterPreference;
  mood: ChatMood;
  deviceHash: string;
  ticket?: string;
  status: LobbyUserStatus;
  joinedBucket: number;
  recentSkips: string[];
}

export interface MatchedPeerInfo {
  sessionId: string;
  badge: UserBadge;
  deviceHash: string;
  roomId: string;
  mood: ChatMood;
  ticket?: string;
}

export interface ChatReplyPayload {
  id: string;
  text: string;
  senderSessionId: string;
}

export interface IncomingChatPacket {
  id: string;
  from: string;
  text: string;
  ts: number;
  replyTo?: ChatReplyPayload;
}

export interface MessageSeenPacket {
  from: string;
  messageIds: string[];
  seenAt: number;
}

export interface MessageReactionPacket {
  from: string;
  messageId: string;
  emoji: string | null;
}

export type MiniGameId = 'ttt' | 'this_or_that' | 'truth_dare';

export interface GameEventPacket {
  from: string;
  game: MiniGameId;
  action: string;
  payload?: Record<string, unknown>;
  ts: number;
}

export interface ThemeChangePacket {
  from: string;
  themeId: string;
  ts: number;
}

export interface MatchmakingCallbacks {
  onOnlineCountChange: (count: number) => void;
  onMatched: (peer: MatchedPeerInfo) => void;
  onMessage: (packet: IncomingChatPacket) => void;
  onMessagesSeen: (packet: MessageSeenPacket) => void;
  onMessageReaction: (packet: MessageReactionPacket) => void;
  onGameEvent: (packet: GameEventPacket) => void;
  onThemeChange: (packet: ThemeChangePacket) => void;
  onPeerTyping: (isTyping: boolean) => void;
  onPeerDisconnected: (reason: 'skip' | 'exit' | 'timeout' | 'banned') => void;
  onMoodRelaxed?: () => void;
}

interface MatchProposePayload {
  roomId: string;
  from: string;
  to: string;
  badge: UserBadge;
  mood: ChatMood;
  deviceHash: string;
  ticket?: string;
}

interface MatchBusyPayload {
  from: string;
  to: string;
}

interface RoomHandshakePayload {
  roomId: string;
  from: string;
  to: string;
  badge: UserBadge;
  mood: ChatMood;
  deviceHash: string;
  ticket?: string;
}

interface TypingPayload {
  from: string;
  isTyping: boolean;
}

interface PeerLeftPayload {
  from: string;
  reason: 'skip' | 'exit' | 'banned';
}

interface RoomRejoinPayload {
  from: string;
  roomId: string;
}

export function generateEphemeralId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
}

function resolveSharedMood(a: ChatMood | undefined, b: ChatMood | undefined): ChatMood {
  const ma = a ?? 'any';
  const mb = b ?? 'any';
  if (ma !== 'any' && ma === mb) return ma;
  if (ma !== 'any' && mb === 'any') return ma;
  if (mb !== 'any' && ma === 'any') return mb;
  return 'any';
}

/**
 * Bidirectional filter, mood, & anti-spoofing compatibility check between two waiting users.
 */
export function isCompatiblePair(
  a: LobbyPresenceUser,
  b: LobbyPresenceUser,
  options: { relaxSkips?: boolean; relaxMood?: boolean } = {}
): boolean {
  if (!a.sessionId || !b.sessionId || a.sessionId === b.sessionId) return false;
  if (a.status !== 'searching' || b.status !== 'searching') return false;

  // Enforce guest restriction: a guest cannot request verified-only rooms
  if (a.badge === 'guest' && a.filterPreference === 'verified_only') return false;
  if (b.badge === 'guest' && b.filterPreference === 'verified_only') return false;

  // Bidirectional filter satisfaction
  if (a.filterPreference === 'verified_only' && b.badge !== 'verified') return false;
  if (b.filterPreference === 'verified_only' && a.badge !== 'verified') return false;

  // Mood preference check (strict initially, relaxes automatically if lobby is quiet)
  if (!options.relaxMood) {
    const moodA = a.mood ?? 'any';
    const moodB = b.mood ?? 'any';
    if (moodA !== 'any' && moodB !== 'any' && moodA !== moodB) {
      return false;
    }
  }

  // Skip cooldown (avoid immediate re-matching after clicking Next)
  if (!options.relaxSkips) {
    if (a.recentSkips.includes(b.sessionId) || b.recentSkips.includes(a.sessionId)) {
      return false;
    }
  }

  return true;
}

/**
 * Pure deterministic canonical pairing function executed identically by every searching client.
 */
export function findDeterministicMatch(
  mySessionId: string,
  snapshot: LobbyPresenceUser[],
  options: {
    relaxSkips?: boolean;
    relaxMood?: boolean;
    backoffPeerIds?: Set<string>;
    blockedDeviceHashes?: Set<string>;
    blockedSessionIds?: Set<string>;
  } = {}
): { peer: LobbyPresenceUser; role: 'initiator' | 'responder' } | null {
  const backoff = options.backoffPeerIds;
  const blockedHashes = options.blockedDeviceHashes;
  const blockedSessions = options.blockedSessionIds;

  const pool = snapshot
    .filter(
      (u) =>
        u.status === 'searching' &&
        Boolean(u.sessionId) &&
        !(backoff && u.sessionId !== mySessionId && backoff.has(u.sessionId)) &&
        !(blockedSessions && u.sessionId !== mySessionId && blockedSessions.has(u.sessionId)) &&
        !(
          blockedHashes &&
          u.sessionId !== mySessionId &&
          Boolean(u.deviceHash) &&
          blockedHashes.has(u.deviceHash)
        )
    )
    .sort((a, b) =>
      a.joinedBucket !== b.joinedBucket
        ? a.joinedBucket - b.joinedBucket
        : a.sessionId.localeCompare(b.sessionId)
    );

  const matched = new Set<string>();

  for (let i = 0; i < pool.length; i++) {
    const a = pool[i];
    if (matched.has(a.sessionId)) continue;

    for (let j = i + 1; j < pool.length; j++) {
      const b = pool[j];
      if (matched.has(b.sessionId)) continue;
      if (
        !isCompatiblePair(a, b, {
          relaxSkips: options.relaxSkips,
          relaxMood: options.relaxMood,
        })
      ) {
        continue;
      }

      matched.add(a.sessionId);
      matched.add(b.sessionId);

      if (a.sessionId === mySessionId || b.sessionId === mySessionId) {
        const peer = a.sessionId === mySessionId ? b : a;
        const role =
          mySessionId.localeCompare(peer.sessionId) < 0 ? 'initiator' : 'responder';
        return { peer, role };
      }
      break;
    }
  }

  return null;
}

const HANDSHAKE_TIMEOUT_MS = 2500;
const HEARTBEAT_INTERVAL_MS = 8000;
const PEER_STALE_TIMEOUT_MS = 26000;
const MOOD_RELAX_AFTER_MS = 12000;
const SKIP_RELAX_AFTER_MS = 15000;
const REJOIN_WAIT_TIMEOUT_MS = 5500;

export class MatchmakingEngine {
  private readonly supabase: SupabaseClient;
  private readonly callbacks: MatchmakingCallbacks;
  public readonly sessionId: string;

  private lobbyChannel: RealtimeChannel | null = null;
  private roomChannel: RealtimeChannel | null = null;

  private badge: UserBadge = 'guest';
  private filterPreference: FilterPreference = 'everyone';
  private mood: ChatMood = 'any';
  private deviceHash = '';
  private ticket: string | undefined = undefined;
  private status: LobbyUserStatus = 'idle';
  private inRoom = false;

  private searchStartedAt = 0;
  private moodRelaxNotified = false;
  private lockedPeerId: string | null = null;
  private activePeer: MatchedPeerInfo | null = null;

  private recentSkips: Array<{ sessionId: string; expiresAt: number }> = [];
  private backoffPeers = new Map<string, number>();
  private blockedDeviceHashes = new Set<string>();
  private blockedSessionIds = new Set<string>();

  private syncDebounceTimer: ReturnType<typeof setTimeout> | null = null;
  private onlineCountThrottleTimer: ReturnType<typeof setTimeout> | null = null;
  private lastEmittedOnlineCount = -1;
  private latestObservedOnlineCount = 1;
  private moodRelaxTimer: ReturnType<typeof setTimeout> | null = null;
  private skipRelaxTimer: ReturnType<typeof setTimeout> | null = null;
  private handshakeTimer: ReturnType<typeof setTimeout> | null = null;
  private heartbeatInterval: ReturnType<typeof setInterval> | null = null;
  private staleCheckInterval: ReturnType<typeof setInterval> | null = null;
  private peerTypingClearTimer: ReturnType<typeof setTimeout> | null = null;
  private rejoinAckResolver: ((ok: boolean) => void) | null = null;
  private lastPeerActivityAt = 0;
  private destroyed = false;

  constructor(
    supabase: SupabaseClient,
    callbacks: MatchmakingCallbacks,
    existingSessionId?: string
  ) {
    this.supabase = supabase;
    this.callbacks = callbacks;
    this.sessionId =
      existingSessionId && existingSessionId.length >= 8
        ? existingSessionId
        : generateEphemeralId();
  }

  /** Loads or updates permanently blocked peer device hashes / session IDs */
  public setBlockedPeers(deviceHashes: Iterable<string>, sessionIds: Iterable<string> = []): void {
    this.blockedDeviceHashes = new Set(Array.from(deviceHashes).filter(Boolean));
    this.blockedSessionIds = new Set(Array.from(sessionIds).filter(Boolean));
  }

  /** Permanently blocks a peer (by deviceHash & sessionId) from matching again */
  public addBlockedPeer(deviceHash?: string, sessionId?: string): void {
    if (deviceHash && deviceHash.length >= 16) {
      this.blockedDeviceHashes.add(deviceHash);
    }
    if (sessionId && sessionId.length >= 8) {
      this.blockedSessionIds.add(sessionId);
    }
  }

  private isPeerBlocked(deviceHash?: string, sessionId?: string): boolean {
    if (sessionId && this.blockedSessionIds.has(sessionId)) return true;
    if (deviceHash && this.blockedDeviceHashes.has(deviceHash)) return true;
    return false;
  }

  private activeRecentSkipIds(): string[] {
    const now = Date.now();
    this.recentSkips = this.recentSkips.filter((s) => s.expiresAt > now).slice(-3);
    return this.recentSkips.map((s) => s.sessionId);
  }

  private activeBackoffSet(): Set<string> {
    const now = Date.now();
    const active = new Set<string>();
    for (const [id, until] of this.backoffPeers.entries()) {
      if (until > now) {
        active.add(id);
      } else {
        this.backoffPeers.delete(id);
      }
    }
    return active;
  }

  private buildPresencePayload(): LobbyPresenceUser {
    return {
      sessionId: this.sessionId,
      badge: this.badge,
      filterPreference: this.badge === 'verified' ? this.filterPreference : 'everyone',
      mood: this.mood,
      deviceHash: this.deviceHash,
      ticket: this.badge === 'verified' ? this.ticket : undefined,
      status: this.status,
      joinedBucket: Math.floor((this.searchStartedAt || Date.now()) / 5000),
      recentSkips: this.activeRecentSkipIds(),
    };
  }

  /** Updates deviceHash asynchronously once server ban-check resolves (enables parallel boot) */
  public setDeviceHash(deviceHash: string): void {
    if (this.destroyed || !deviceHash || this.deviceHash === deviceHash) return;
    this.deviceHash = deviceHash;
    if (this.lobbyChannel && !this.inRoom) {
      void this.trackPresence();
    }
  }

  /** Connects to `butex-lobby` Presence to track live online count immediately */
  public async connectLobby(deviceHash: string): Promise<void> {
    if (this.destroyed) return;
    this.deviceHash = deviceHash;

    if (this.lobbyChannel) {
      await this.trackPresence();
      return;
    }

    const channel = this.supabase.channel(LOBBY_CHANNEL_NAME, {
      config: {
        presence: { key: this.sessionId },
        broadcast: { self: false },
      },
    });

    channel
      .on('presence', { event: 'sync' }, () => {
        this.handleLobbySync();
      })
      .on('broadcast', { event: 'MATCH_PROPOSE' }, ({ payload }) => {
        void this.handleMatchPropose(payload as MatchProposePayload);
      })
      .on('broadcast', { event: 'MATCH_BUSY' }, ({ payload }) => {
        this.handleMatchBusy(payload as MatchBusyPayload);
      });

    this.lobbyChannel = channel;

    await new Promise<void>((resolve) => {
      channel.subscribe((subStatus) => {
        if (subStatus === 'SUBSCRIBED') {
          void this.trackPresence().finally(() => resolve());
        } else if (subStatus === 'CHANNEL_ERROR' || subStatus === 'TIMED_OUT') {
          resolve();
        }
      });
    });
  }

  private async trackPresence(force = false): Promise<void> {
    if (!this.lobbyChannel || this.destroyed || (this.inRoom && !force)) return;
    try {
      await this.lobbyChannel.track(this.buildPresencePayload());
    } catch {
      // Ignore transient reconnect track errors
    }
  }

  private clearSearchTimers(): void {
    if (this.moodRelaxTimer) {
      clearTimeout(this.moodRelaxTimer);
      this.moodRelaxTimer = null;
    }
    if (this.skipRelaxTimer) {
      clearTimeout(this.skipRelaxTimer);
      this.skipRelaxTimer = null;
    }
  }

  public async startSearching(
    badge: UserBadge,
    filterPreference: FilterPreference,
    deviceHash: string,
    options: { mood?: ChatMood; ticket?: string } = {}
  ): Promise<void> {
    if (this.destroyed) return;
    this.clearSearchTimers();
    await this.teardownRoom(false);

    this.badge = badge;
    this.filterPreference = badge === 'verified' ? filterPreference : 'everyone';
    this.mood = options.mood ?? 'any';
    this.ticket = badge === 'verified' ? options.ticket : undefined;
    this.deviceHash = deviceHash;
    this.inRoom = false;
    this.lockedPeerId = null;
    this.activePeer = null;
    this.status = 'searching';
    this.searchStartedAt = Date.now();
    this.moodRelaxNotified = false;

    if (!this.lobbyChannel) {
      await this.connectLobby(deviceHash);
    } else {
      await this.trackPresence();
    }

    // Automatically relax mood filter after 12s so users never stall in a quiet mood queue
    if (this.mood !== 'any') {
      this.moodRelaxTimer = setTimeout(() => {
        if (!this.destroyed && this.status === 'searching' && !this.inRoom) {
          void this.relaxMoodNow();
        }
      }, MOOD_RELAX_AFTER_MS);
    }

    this.skipRelaxTimer = setTimeout(() => {
      if (!this.destroyed && this.status === 'searching' && !this.inRoom) {
        this.scheduleMatchEvaluation();
      }
    }, SKIP_RELAX_AFTER_MS + 200);

    this.scheduleMatchEvaluation();
  }

  /** Switches an active search from a specific mood to `'any'` immediately */
  public async relaxMoodNow(): Promise<void> {
    if (this.destroyed || this.status !== 'searching' || this.inRoom) return;
    if (this.mood === 'any') return;
    this.mood = 'any';
    if (!this.moodRelaxNotified) {
      this.moodRelaxNotified = true;
      this.callbacks.onMoodRelaxed?.();
    }
    await this.trackPresence();
    this.scheduleMatchEvaluation();
  }

  public async cancelSearching(): Promise<void> {
    if (this.destroyed) return;
    this.clearSearchTimers();
    this.clearHandshakeTimer();
    this.lockedPeerId = null;
    this.status = 'idle';
    await this.teardownRoom(false);
    await this.trackPresence();
  }

  /**
   * Attempts to seamlessly rejoin a previous room after a quick page reload or transient drop.
   * Returns true if the peer responds within REJOIN_WAIT_TIMEOUT_MS.
   */
  public async rejoinRoom(
    peer: MatchedPeerInfo,
    badge: UserBadge,
    filterPreference: FilterPreference,
    deviceHash: string,
    ticket?: string
  ): Promise<boolean> {
    if (this.destroyed) return false;
    this.clearSearchTimers();
    this.clearHandshakeTimer();

    this.badge = badge;
    this.filterPreference = badge === 'verified' ? filterPreference : 'everyone';
    this.mood = peer.mood ?? 'any';
    this.ticket = badge === 'verified' ? ticket : undefined;
    this.deviceHash = deviceHash;
    this.activePeer = peer;
    this.lockedPeerId = peer.sessionId;
    this.status = 'chatting';

    try {
      await this.subscribePrivateRoom(peer.roomId, 'responder', peer.sessionId, peer);
      this.inRoom = true;
      this.lastPeerActivityAt = Date.now();
      this.startRoomHeartbeat();

      const confirmed = await new Promise<boolean>((resolve) => {
        const sendRejoinPing = () => {
          void this.roomChannel?.send({
            type: 'broadcast',
            event: 'ROOM_REJOIN',
            payload: {
              from: this.sessionId,
              roomId: peer.roomId,
            } satisfies RoomRejoinPayload,
          });
        };

        const retryTimer = setTimeout(() => {
          if (this.rejoinAckResolver) {
            sendRejoinPing();
          }
        }, 1800);

        const timer = setTimeout(() => {
          clearTimeout(retryTimer);
          if (this.rejoinAckResolver) {
            this.rejoinAckResolver = null;
            resolve(false);
          }
        }, REJOIN_WAIT_TIMEOUT_MS);

        this.rejoinAckResolver = (ok: boolean) => {
          clearTimeout(retryTimer);
          clearTimeout(timer);
          this.rejoinAckResolver = null;
          resolve(ok);
        };

        sendRejoinPing();
        void this.trackPresence(true);
      });

      if (!confirmed && !this.destroyed) {
        await this.handleRemoteDisconnect('timeout');
      }
      return confirmed;
    } catch {
      await this.handleRemoteDisconnect('timeout');
      return false;
    }
  }

  private resolvePendingRejoin(ok: boolean): void {
    if (this.rejoinAckResolver) {
      const fn = this.rejoinAckResolver;
      this.rejoinAckResolver = null;
      fn(ok);
    }
  }

  private getLobbySnapshot(): LobbyPresenceUser[] {
    if (!this.lobbyChannel) return [];
    const state = this.lobbyChannel.presenceState<LobbyPresenceUser>();
    const users: LobbyPresenceUser[] = [];
    const seen = new Set<string>();

    for (const metas of Object.values(state)) {
      if (!Array.isArray(metas) || metas.length === 0) continue;
      const latest = metas[metas.length - 1];
      if (latest?.sessionId && !seen.has(latest.sessionId)) {
        seen.add(latest.sessionId);
        users.push(latest);
      }
    }
    return users;
  }

  private handleLobbySync(): void {
    if (this.destroyed) return;
    const snapshot = this.getLobbySnapshot();
    const count = Math.max(1, snapshot.length);
    this.latestObservedOnlineCount = count;

    // Emit immediately on first sync, then throttle burst updates (800ms) so 100+ simultaneous joins never cause UI churn
    if (this.lastEmittedOnlineCount === -1) {
      this.lastEmittedOnlineCount = count;
      this.callbacks.onOnlineCountChange(count);
    } else if (count !== this.lastEmittedOnlineCount && !this.onlineCountThrottleTimer) {
      this.onlineCountThrottleTimer = setTimeout(() => {
        this.onlineCountThrottleTimer = null;
        if (!this.destroyed && this.latestObservedOnlineCount !== this.lastEmittedOnlineCount) {
          this.lastEmittedOnlineCount = this.latestObservedOnlineCount;
          this.callbacks.onOnlineCountChange(this.lastEmittedOnlineCount);
        }
      }, 800);
    }

    if (this.status === 'searching' && !this.lockedPeerId && !this.inRoom) {
      this.scheduleMatchEvaluation();
    }
  }

  private scheduleMatchEvaluation(): void {
    if (this.syncDebounceTimer) clearTimeout(this.syncDebounceTimer);
    this.syncDebounceTimer = setTimeout(() => {
      void this.evaluateDeterministicMatch();
    }, 120);
  }

  private async evaluateDeterministicMatch(): Promise<void> {
    if (this.destroyed || this.status !== 'searching' || this.lockedPeerId || this.inRoom) {
      return;
    }

    const snapshot = this.getLobbySnapshot();
    const elapsed = Date.now() - this.searchStartedAt;
    const relaxSkips = elapsed > SKIP_RELAX_AFTER_MS;
    const relaxMood = this.mood === 'any' || elapsed > MOOD_RELAX_AFTER_MS;

    const result = findDeterministicMatch(this.sessionId, snapshot, {
      relaxSkips,
      relaxMood,
      backoffPeerIds: this.activeBackoffSet(),
      blockedDeviceHashes: this.blockedDeviceHashes,
      blockedSessionIds: this.blockedSessionIds,
    });

    if (!result) return;

    // ONLY the lexicographically smaller sessionId initiates the room
    if (result.role === 'initiator') {
      await this.initiateHandshake(result.peer);
    }
  }

  private async initiateHandshake(peer: LobbyPresenceUser): Promise<void> {
    if (this.destroyed || this.lockedPeerId || this.inRoom) return;

    this.lockedPeerId = peer.sessionId;
    this.status = 'handshaking';
    await this.trackPresence();

    const roomId = `room_${generateEphemeralId()}`;

    try {
      await this.subscribePrivateRoom(roomId, 'initiator', peer.sessionId);

      // Start timeout guard before sending proposal
      this.startHandshakeTimeout(peer.sessionId);

      await this.lobbyChannel?.send({
        type: 'broadcast',
        event: 'MATCH_PROPOSE',
        payload: {
          roomId,
          from: this.sessionId,
          to: peer.sessionId,
          badge: this.badge,
          mood: this.mood,
          deviceHash: this.deviceHash,
          ticket: this.badge === 'verified' ? this.ticket : undefined,
        } satisfies MatchProposePayload,
      });
    } catch {
      await this.recoverFromFailedHandshake(peer.sessionId, 3000);
    }
  }

  private async handleMatchPropose(payload: MatchProposePayload): Promise<void> {
    if (this.destroyed || !payload || payload.to !== this.sessionId) return;

    // Strict lexicographical tie-breaker invariant: initiator MUST be < responder
    if (payload.from.localeCompare(this.sessionId) >= 0) return;

    // Busy check: already in room, not searching, or locked onto a different peer
    if (
      this.inRoom ||
      this.status !== 'searching' ||
      (this.lockedPeerId && this.lockedPeerId !== payload.from)
    ) {
      void this.lobbyChannel?.send({
        type: 'broadcast',
        event: 'MATCH_BUSY',
        payload: { from: this.sessionId, to: payload.from } satisfies MatchBusyPayload,
      });
      return;
    }

    // Reject permanently blocked peers even if they initiate
    if (this.isPeerBlocked(payload.deviceHash, payload.from)) {
      void this.lobbyChannel?.send({
        type: 'broadcast',
        event: 'MATCH_BUSY',
        payload: { from: this.sessionId, to: payload.from } satisfies MatchBusyPayload,
      });
      return;
    }

    // Verify filter compatibility on responder side
    if (
      this.badge === 'verified' &&
      this.filterPreference === 'verified_only' &&
      payload.badge !== 'verified'
    ) {
      void this.lobbyChannel?.send({
        type: 'broadcast',
        event: 'MATCH_BUSY',
        payload: { from: this.sessionId, to: payload.from } satisfies MatchBusyPayload,
      });
      return;
    }

    this.lockedPeerId = payload.from;
    this.status = 'handshaking';
    await this.trackPresence();

    const sharedMood = resolveSharedMood(this.mood, payload.mood);

    try {
      await this.subscribePrivateRoom(payload.roomId, 'responder', payload.from, {
        sessionId: payload.from,
        badge: payload.badge,
        deviceHash: payload.deviceHash,
        roomId: payload.roomId,
        mood: sharedMood,
        ticket: payload.ticket,
      });

      this.startHandshakeTimeout(payload.from);

      await this.roomChannel?.send({
        type: 'broadcast',
        event: 'ROOM_ACCEPT',
        payload: {
          roomId: payload.roomId,
          from: this.sessionId,
          to: payload.from,
          badge: this.badge,
          mood: this.mood,
          deviceHash: this.deviceHash,
          ticket: this.badge === 'verified' ? this.ticket : undefined,
        } satisfies RoomHandshakePayload,
      });
    } catch {
      await this.recoverFromFailedHandshake(payload.from, 3000);
    }
  }

  private handleMatchBusy(payload: MatchBusyPayload): void {
    if (this.destroyed || !payload || payload.to !== this.sessionId) return;
    if (this.lockedPeerId === payload.from && !this.inRoom) {
      void this.recoverFromFailedHandshake(payload.from, 1600);
    }
  }

  private startHandshakeTimeout(peerId: string): void {
    this.clearHandshakeTimer();
    this.handshakeTimer = setTimeout(() => {
      if (!this.inRoom && this.lockedPeerId === peerId) {
        void this.recoverFromFailedHandshake(peerId, 4500);
      }
    }, HANDSHAKE_TIMEOUT_MS);
  }

  private clearHandshakeTimer(): void {
    if (this.handshakeTimer) {
      clearTimeout(this.handshakeTimer);
      this.handshakeTimer = null;
    }
  }

  private async recoverFromFailedHandshake(peerId: string, backoffMs: number): Promise<void> {
    this.clearHandshakeTimer();
    this.backoffPeers.set(peerId, Date.now() + backoffMs);
    this.lockedPeerId = null;
    await this.teardownRoom(false);

    if (!this.destroyed && this.status === 'handshaking') {
      this.status = 'searching';
      await this.trackPresence();
      this.scheduleMatchEvaluation();
    }
  }

  private async subscribePrivateRoom(
    roomId: string,
    role: 'initiator' | 'responder',
    expectedPeerId: string,
    knownPeer?: MatchedPeerInfo
  ): Promise<void> {
    await this.teardownRoom(false);

    const channel = this.supabase.channel(roomId, {
      config: {
        broadcast: { self: false, ack: true },
      },
    });

    channel
      .on('broadcast', { event: 'ROOM_ACCEPT' }, ({ payload }) => {
        const data = payload as RoomHandshakePayload;
        if (role !== 'initiator' || this.inRoom) return;
        if (data.from !== expectedPeerId || data.to !== this.sessionId) return;

        void this.completeInitiatorHandshake({
          sessionId: data.from,
          badge: data.badge,
          deviceHash: data.deviceHash,
          roomId,
          mood: resolveSharedMood(this.mood, data.mood),
          ticket: data.ticket,
        });
      })
      .on('broadcast', { event: 'ROOM_CONFIRM' }, ({ payload }) => {
        const data = payload as RoomHandshakePayload;
        if (role !== 'responder' || this.inRoom) return;
        if (data.from !== expectedPeerId || data.to !== this.sessionId) return;

        const peerInfo: MatchedPeerInfo = knownPeer ?? {
          sessionId: data.from,
          badge: data.badge,
          deviceHash: data.deviceHash,
          roomId,
          mood: resolveSharedMood(this.mood, data.mood),
          ticket: data.ticket,
        };
        void this.finalizeRoomConnection(peerInfo);
      })
      .on('broadcast', { event: 'ROOM_REJOIN' }, ({ payload }) => {
        if (!this.inRoom) return;
        const data = payload as RoomRejoinPayload;
        if (!data || data.from === this.sessionId) return;
        this.lastPeerActivityAt = Date.now();
        this.resolvePendingRejoin(true);
        void this.roomChannel?.send({
          type: 'broadcast',
          event: 'ROOM_REJOIN_ACK',
          payload: { from: this.sessionId, roomId } satisfies RoomRejoinPayload,
        });
      })
      .on('broadcast', { event: 'ROOM_REJOIN_ACK' }, ({ payload }) => {
        if (!this.inRoom) return;
        const data = payload as RoomRejoinPayload;
        if (!data || data.from === this.sessionId) return;
        this.lastPeerActivityAt = Date.now();
        this.resolvePendingRejoin(true);
      })
      .on('broadcast', { event: 'CHAT_MSG' }, ({ payload }) => {
        if (!this.inRoom) return;
        const msg = payload as IncomingChatPacket;
        if (!msg || msg.from === this.sessionId) return;
        this.lastPeerActivityAt = Date.now();
        this.resolvePendingRejoin(true);
        this.callbacks.onPeerTyping(false);
        this.callbacks.onMessage(msg);
      })
      .on('broadcast', { event: 'TYPING' }, ({ payload }) => {
        if (!this.inRoom) return;
        const data = payload as TypingPayload;
        if (!data || data.from === this.sessionId) return;
        this.lastPeerActivityAt = Date.now();
        this.resolvePendingRejoin(true);
        this.callbacks.onPeerTyping(Boolean(data.isTyping));

        if (this.peerTypingClearTimer) clearTimeout(this.peerTypingClearTimer);
        if (data.isTyping) {
          this.peerTypingClearTimer = setTimeout(() => {
            this.callbacks.onPeerTyping(false);
          }, 3200);
        }
      })
      .on('broadcast', { event: 'MSG_SEEN' }, ({ payload }) => {
        if (!this.inRoom) return;
        const data = payload as MessageSeenPacket;
        if (
          !data ||
          data.from === this.sessionId ||
          !Array.isArray(data.messageIds) ||
          data.messageIds.length === 0
        ) {
          return;
        }
        this.lastPeerActivityAt = Date.now();
        this.resolvePendingRejoin(true);
        this.callbacks.onMessagesSeen(data);
      })
      .on('broadcast', { event: 'MSG_REACT' }, ({ payload }) => {
        if (!this.inRoom) return;
        const data = payload as MessageReactionPacket;
        if (!data || data.from === this.sessionId || !data.messageId) return;
        this.lastPeerActivityAt = Date.now();
        this.resolvePendingRejoin(true);
        this.callbacks.onMessageReaction(data);
      })
      .on('broadcast', { event: 'GAME_EVENT' }, ({ payload }) => {
        if (!this.inRoom) return;
        const data = payload as GameEventPacket;
        if (!data || data.from === this.sessionId || !data.game) return;
        this.lastPeerActivityAt = Date.now();
        this.resolvePendingRejoin(true);
        this.callbacks.onGameEvent(data);
      })
      .on('broadcast', { event: 'THEME_CHANGE' }, ({ payload }) => {
        if (!this.inRoom) return;
        const data = payload as ThemeChangePacket;
        if (!data || data.from === this.sessionId || !data.themeId) return;
        this.lastPeerActivityAt = Date.now();
        this.resolvePendingRejoin(true);
        this.callbacks.onThemeChange(data);
      })
      .on('broadcast', { event: 'HEARTBEAT' }, () => {
        if (this.inRoom) {
          this.lastPeerActivityAt = Date.now();
          this.resolvePendingRejoin(true);
        }
      })
      .on('broadcast', { event: 'PEER_LEFT' }, ({ payload }) => {
        if (!this.inRoom) return;
        const data = payload as PeerLeftPayload;
        if (data?.from === this.sessionId) return;
        this.resolvePendingRejoin(false);
        void this.handleRemoteDisconnect(data?.reason ?? 'exit');
      });

    this.roomChannel = channel;

    await new Promise<void>((resolve, reject) => {
      channel.subscribe((subStatus) => {
        if (subStatus === 'SUBSCRIBED') {
          resolve();
        } else if (subStatus === 'CHANNEL_ERROR' || subStatus === 'TIMED_OUT') {
          reject(new Error(`Failed to subscribe to ${roomId}`));
        }
      });
    });
  }

  private async completeInitiatorHandshake(peer: MatchedPeerInfo): Promise<void> {
    if (!this.roomChannel || this.inRoom) return;
    await this.roomChannel.send({
      type: 'broadcast',
      event: 'ROOM_CONFIRM',
      payload: {
        roomId: peer.roomId,
        from: this.sessionId,
        to: peer.sessionId,
        badge: this.badge,
        mood: this.mood,
        deviceHash: this.deviceHash,
        ticket: this.badge === 'verified' ? this.ticket : undefined,
      } satisfies RoomHandshakePayload,
    });
    await this.finalizeRoomConnection(peer);
  }

  private async finalizeRoomConnection(peer: MatchedPeerInfo): Promise<void> {
    this.clearSearchTimers();
    this.clearHandshakeTimer();
    this.inRoom = true;
    this.activePeer = peer;
    this.status = 'chatting';
    this.lastPeerActivityAt = Date.now();

    // Keep user tracked as 'chatting' so live online count includes active chatters without matchmaking interference
    await this.trackPresence(true);

    this.startRoomHeartbeat();
    this.callbacks.onMatched(peer);
  }

  private startRoomHeartbeat(): void {
    this.stopRoomHeartbeat();

    this.heartbeatInterval = setInterval(() => {
      if (!this.inRoom || !this.roomChannel) return;
      void this.roomChannel.send({
        type: 'broadcast',
        event: 'HEARTBEAT',
        payload: { from: this.sessionId, ts: Date.now() },
      });
    }, HEARTBEAT_INTERVAL_MS);

    this.staleCheckInterval = setInterval(() => {
      if (!this.inRoom) return;
      if (Date.now() - this.lastPeerActivityAt > PEER_STALE_TIMEOUT_MS) {
        void this.handleRemoteDisconnect('timeout');
      }
    }, 5000);
  }

  private stopRoomHeartbeat(): void {
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
      this.heartbeatInterval = null;
    }
    if (this.staleCheckInterval) {
      clearInterval(this.staleCheckInterval);
      this.staleCheckInterval = null;
    }
    if (this.peerTypingClearTimer) {
      clearTimeout(this.peerTypingClearTimer);
      this.peerTypingClearTimer = null;
    }
  }

  private async handleRemoteDisconnect(
    reason: 'skip' | 'exit' | 'timeout' | 'banned'
  ): Promise<void> {
    this.stopRoomHeartbeat();
    this.resolvePendingRejoin(false);
    this.inRoom = false;
    this.lockedPeerId = null;
    await this.teardownRoom(false);
    this.callbacks.onPeerTyping(false);
    this.callbacks.onPeerDisconnected(reason);
  }

  public async sendChatMessage(
    id: string,
    text: string,
    replyTo?: ChatReplyPayload
  ): Promise<boolean> {
    if (!this.inRoom || !this.roomChannel) return false;
    const resp = await this.roomChannel.send({
      type: 'broadcast',
      event: 'CHAT_MSG',
      payload: {
        id,
        from: this.sessionId,
        text,
        ts: Date.now(),
        ...(replyTo ? { replyTo } : {}),
      } satisfies IncomingChatPacket,
    });
    return resp === 'ok';
  }

  public sendTyping(isTyping: boolean): void {
    if (!this.inRoom || !this.roomChannel) return;
    void this.roomChannel.send({
      type: 'broadcast',
      event: 'TYPING',
      payload: { from: this.sessionId, isTyping } satisfies TypingPayload,
    });
  }

  public sendMessagesSeen(messageIds: string[]): void {
    if (!this.inRoom || !this.roomChannel || messageIds.length === 0) return;
    void this.roomChannel.send({
      type: 'broadcast',
      event: 'MSG_SEEN',
      payload: {
        from: this.sessionId,
        messageIds,
        seenAt: Date.now(),
      } satisfies MessageSeenPacket,
    });
  }

  public sendMessageReaction(messageId: string, emoji: string | null): void {
    if (!this.inRoom || !this.roomChannel) return;
    void this.roomChannel.send({
      type: 'broadcast',
      event: 'MSG_REACT',
      payload: {
        from: this.sessionId,
        messageId,
        emoji,
      } satisfies MessageReactionPacket,
    });
  }

  public sendGameEvent(
    game: MiniGameId,
    action: string,
    payload?: Record<string, unknown>
  ): void {
    if (!this.inRoom || !this.roomChannel) return;
    void this.roomChannel.send({
      type: 'broadcast',
      event: 'GAME_EVENT',
      payload: {
        from: this.sessionId,
        game,
        action,
        payload,
        ts: Date.now(),
      } satisfies GameEventPacket,
    });
  }

  public sendThemeChange(themeId: string): void {
    if (!this.inRoom || !this.roomChannel) return;
    void this.roomChannel.send({
      type: 'broadcast',
      event: 'THEME_CHANGE',
      payload: {
        from: this.sessionId,
        themeId,
        ts: Date.now(),
      } satisfies ThemeChangePacket,
    });
  }

  public async leaveRoom(reason: 'skip' | 'exit' | 'banned'): Promise<void> {
    if (this.activePeer && reason === 'skip') {
      this.recentSkips.push({
        sessionId: this.activePeer.sessionId,
        expiresAt: Date.now() + 30000,
      });
    }
    this.resolvePendingRejoin(false);
    this.inRoom = false;
    this.lockedPeerId = null;
    this.activePeer = null;
    this.status = 'idle';
    await this.teardownRoom(true, reason);
    await this.trackPresence();
  }

  private async teardownRoom(
    notifyPeer: boolean,
    reason: 'skip' | 'exit' | 'banned' = 'exit'
  ): Promise<void> {
    this.stopRoomHeartbeat();
    const ch = this.roomChannel;
    this.roomChannel = null;
    if (!ch) return;

    if (notifyPeer) {
      try {
        await ch.send({
          type: 'broadcast',
          event: 'PEER_LEFT',
          payload: { from: this.sessionId, reason } satisfies PeerLeftPayload,
        });
      } catch {
        // Best-effort disconnect notification
      }
    }

    try {
      await this.supabase.removeChannel(ch);
    } catch {
      // Ignore cleanup errors
    }
  }

  public async destroy(notifyPeer = false): Promise<void> {
    if (this.destroyed) return;
    this.destroyed = true;

    this.clearSearchTimers();
    this.resolvePendingRejoin(false);
    if (this.syncDebounceTimer) clearTimeout(this.syncDebounceTimer);
    if (this.onlineCountThrottleTimer) clearTimeout(this.onlineCountThrottleTimer);
    this.clearHandshakeTimer();
    await this.teardownRoom(notifyPeer && this.inRoom, 'exit');

    const lobby = this.lobbyChannel;
    this.lobbyChannel = null;
    if (lobby) {
      try {
        await lobby.untrack();
      } catch {
        // Ignore
      }
      try {
        await this.supabase.removeChannel(lobby);
      } catch {
        // Ignore
      }
    }
  }
}
