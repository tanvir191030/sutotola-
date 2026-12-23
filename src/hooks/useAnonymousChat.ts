'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  MatchmakingEngine,
  generateEphemeralId,
  type ChatMood,
  type ChatReplyPayload,
  type FilterPreference,
  type GameEventPacket,
  type MatchedPeerInfo,
  type MiniGameId,
  type UserBadge,
} from '@/lib/matchmaking';
import { inspectMessage } from '@/lib/securityFilter';
import {
  getSupabaseRealtimeClient,
  isSupabaseRealtimeConfigured,
} from '@/lib/supabase/client';
import {
  DEFAULT_CHAT_BG,
  getChatBackgroundPreset,
  isValidChatBackgroundId,
  readSavedChatBackground,
  saveChatBackground,
  type ChatBackgroundId,
} from '@/lib/chat/backgrounds';
import {
  playGameSound,
  playMatchSound,
  playMessageSound,
  readSoundEnabled,
  saveSoundEnabled,
} from '@/lib/chat/sounds';
import { BN_COPY, toBengaliDigits } from '@/lib/i18n/bn';

export type ChatLifecyclePhase = 'idle' | 'searching' | 'connected' | 'disconnected';

export interface ReplySnapshot {
  id: string;
  sender: 'self' | 'peer';
  text: string;
}

export interface EphemeralChatMessage {
  id: string;
  sender: 'self' | 'peer';
  text: string;
  timeBn: string;
  status?: 'sent' | 'seen';
  seenTimeBn?: string;
  replyTo?: ReplySnapshot;
  reactions?: {
    self?: string;
    peer?: string;
  };
}

export interface BanState {
  isBanned: boolean;
  banType: 'none' | 'temp_24h' | 'permanent';
  banReason: string | null;
  bannedUntil: string | null;
  strikeCount: number;
}

export interface ChatToast {
  id: number;
  tone: 'warning' | 'success';
  message: string;
}

export interface DispatchedGameEvent {
  seq: number;
  packet: GameEventPacket;
}

interface StoredActiveChat {
  roomId: string;
  peer: MatchedPeerInfo;
  messages: EphemeralChatMessage[];
  myBadge: UserBadge;
  myFilter: FilterPreference;
  myMood: ChatMood;
  myTicket?: string;
  chatBackgroundId?: ChatBackgroundId;
  savedAt: number;
}

const FALLBACK_VISITOR_STORAGE = 'butex_ephemeral_fp_v1';
const TAB_FP_CACHE_KEY = 'sutotola_fp_cache_v1';
const TAB_SESSION_ID_KEY = 'sutotola_tab_sid_v1';
const ACTIVE_CHAT_SNAPSHOT_KEY = 'sutotola_active_chat_v1';
const BLOCKED_PEERS_STORAGE_KEY = 'sutotola_blocked_peers_v1';
const RESTORE_MAX_AGE_MS = 24000;

function readBlockedPeerHashes(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(BLOCKED_PEERS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed)
      ? parsed.filter((x): x is string => typeof x === 'string' && x.length >= 16).slice(-200)
      : [];
  } catch {
    return [];
  }
}

function persistBlockedPeerHash(hash?: string): void {
  if (typeof window === 'undefined' || !hash || hash.length < 16) return;
  try {
    const current = readBlockedPeerHashes();
    if (!current.includes(hash)) {
      const next = [...current, hash].slice(-200);
      window.localStorage.setItem(BLOCKED_PEERS_STORAGE_KEY, JSON.stringify(next));
    }
  } catch {
    // Ignore storage errors
  }
}

const MOCK_OPENERS: readonly string[] = [
  'সালাম! কেমন আছো? ক্যাম্পাসে আছো নাকি বাসায়?',
  'হাই! আজকে বিকেলে ক্যাম্পাসে বাতাসটা দারুণ ছিল, তুমি কোন ব্যাচ?',
  'হ্যালো! টার্ম ফাইনালের পড়াশোনা কেমন চলছে?',
];

const MOCK_REPLIES: readonly string[] = [
  'দারুণ! আজকাল তেজগাঁও ক্যাম্পাসের সন্ধ্যাগুলো আসলেই খুব শান্ত লাগে।',
  'বাহ! আমারও একই অবস্থা। ল্যাব রিপোর্ট শেষ করতে করতে রাত হয়ে যায়।',
  'হাহা ঠিক বলেছ! বাদামতলার চা আর সন্ধ্যার আড্ডা সত্যিই মিস করার মতো না।',
  'খুব ভালো লাগল কথা বলে! তোমার ডিপার্টমেন্টে এখন ক্লাস প্রেসার কেমন?',
];

function formatNowBengali(): string {
  const now = new Date();
  const h = String(now.getHours()).padStart(2, '0');
  const m = String(now.getMinutes()).padStart(2, '0');
  return toBengaliDigits(`${h}:${m}`);
}

function getOrCreateTabSessionId(): string {
  if (typeof window === 'undefined') return generateEphemeralId();
  try {
    const existing = window.sessionStorage.getItem(TAB_SESSION_ID_KEY);
    if (existing && existing.length >= 8) return existing;
    const created = generateEphemeralId();
    window.sessionStorage.setItem(TAB_SESSION_ID_KEY, created);
    return created;
  } catch {
    return generateEphemeralId();
  }
}

function readActiveChatSnapshot(): StoredActiveChat | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(ACTIVE_CHAT_SNAPSHOT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredActiveChat;
    if (!parsed || !parsed.roomId || !parsed.peer?.sessionId) return null;
    if (Date.now() - Number(parsed.savedAt ?? 0) > RESTORE_MAX_AGE_MS) {
      window.sessionStorage.removeItem(ACTIVE_CHAT_SNAPSHOT_KEY);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function writeActiveChatSnapshot(snapshot: StoredActiveChat): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(ACTIVE_CHAT_SNAPSHOT_KEY, JSON.stringify(snapshot));
  } catch {
    // Ignore quota errors
  }
}

function clearActiveChatSnapshot(): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.removeItem(ACTIVE_CHAT_SNAPSHOT_KEY);
  } catch {
    // Ignore storage errors
  }
}

async function resolveVisitorId(): Promise<string> {
  // Fast path: reuse tab-cached visitorId on reloads (0ms, zero heavy fingerprinting)
  try {
    const cached = window.sessionStorage.getItem(TAB_FP_CACHE_KEY);
    if (cached && cached.length >= 8) return cached;
  } catch {
    // Ignore storage error
  }

  try {
    // Code-split FingerprintJS out of the critical first-paint JS bundle
    const fpModule = await import('@fingerprintjs/fingerprintjs');
    const fp = await fpModule.default.load();
    const res = await fp.get();
    if (res.visitorId && res.visitorId.length >= 8) {
      try {
        window.sessionStorage.setItem(TAB_FP_CACHE_KEY, res.visitorId);
      } catch {
        // Ignore
      }
      return res.visitorId;
    }
  } catch {
    // Fallback if browser blocks canvas/audio fingerprinting APIs
  }
  try {
    const existing = window.localStorage.getItem(FALLBACK_VISITOR_STORAGE);
    if (existing && existing.length >= 8) return existing;
    const generated = `fp_${generateEphemeralId().replace(/-/g, '')}`;
    window.localStorage.setItem(FALLBACK_VISITOR_STORAGE, generated);
    return generated;
  } catch {
    return `fp_${generateEphemeralId().replace(/-/g, '')}`;
  }
}

export function useAnonymousChat() {
  const isRealtimeEnabled = isSupabaseRealtimeConfigured();

  const [tabSessionId, setTabSessionId] = useState<string>('');
  const [checkingBan, setCheckingBan] = useState(true);
  const [banState, setBanState] = useState<BanState>({
    isBanned: false,
    banType: 'none',
    banReason: null,
    bannedUntil: null,
    strikeCount: 0,
  });

  const [onlineCount, setOnlineCount] = useState<number>(isRealtimeEnabled ? 1 : 42);
  const [phase, setPhase] = useState<ChatLifecyclePhase>('idle');
  const [reconnecting, setReconnecting] = useState(false);
  const [peer, setPeer] = useState<MatchedPeerInfo | null>(null);
  const [messages, setMessages] = useState<EphemeralChatMessage[]>([]);
  const [peerTyping, setPeerTyping] = useState(false);
  const [toast, setToast] = useState<ChatToast | null>(null);

  const [activeMood, setActiveMood] = useState<ChatMood>('any');
  const [moodRelaxed, setMoodRelaxed] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [chatBackgroundId, setChatBackgroundId] = useState<ChatBackgroundId>(DEFAULT_CHAT_BG);
  const [lastGameEvent, setLastGameEvent] = useState<DispatchedGameEvent | null>(null);

  const visitorIdRef = useRef<string>('');
  const deviceHashRef = useRef<string>('');
  const banCheckPromiseRef = useRef<Promise<boolean> | null>(null);
  const engineRef = useRef<MatchmakingEngine | null>(null);
  const tabSessionIdRef = useRef<string>('');

  const activeBadgeRef = useRef<UserBadge>('guest');
  const activeFilterRef = useRef<FilterPreference>('everyone');
  const activeMoodRef = useRef<ChatMood>('any');
  const activeTicketRef = useRef<string | undefined>(undefined);
  const soundEnabledRef = useRef<boolean>(true);
  const gameSeqRef = useRef<number>(0);

  const lastSentAtRef = useRef<number>(0);
  const lastPeerMsgAtRef = useRef<number>(0);
  const lastTypingEmitAtRef = useRef<number>(0);
  const lastTypingStateRef = useRef<boolean>(false);
  const recentSelfTextsRef = useRef<string[]>([]);
  const recentPeerTextsRef = useRef<string[]>([]);
  const unseenPeerMsgIdsRef = useRef<string[]>([]);
  const seenFlushTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mockSearchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mockSeenTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mockReplyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mockGameTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mockSeedRef = useRef<number>(0);

  useEffect(() => {
    const enabled = readSoundEnabled();
    soundEnabledRef.current = enabled;
    setSoundEnabled(enabled);
    setChatBackgroundId(readSavedChatBackground());
  }, []);

  const changeChatBackground = useCallback((id: ChatBackgroundId) => {
    if (!isValidChatBackgroundId(id)) return;
    setChatBackgroundId(id);
    saveChatBackground(id);
    engineRef.current?.sendThemeChange(id);
  }, []);

  const toggleSound = useCallback(() => {
    setSoundEnabled((prev) => {
      const next = !prev;
      soundEnabledRef.current = next;
      saveSoundEnabled(next);
      return next;
    });
  }, []);

  const showToast = useCallback((message: string, tone: 'warning' | 'success' = 'warning') => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast({ id: Date.now(), tone, message });
    toastTimerRef.current = setTimeout(() => {
      setToast(null);
    }, 5000);
  }, []);

  const dismissToast = useCallback(() => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast(null);
  }, []);

  const flushPendingSeen = useCallback(() => {
    if (seenFlushTimerRef.current) {
      clearTimeout(seenFlushTimerRef.current);
      seenFlushTimerRef.current = null;
    }
    if (typeof document !== 'undefined' && document.visibilityState !== 'visible') {
      return;
    }
    const pending = unseenPeerMsgIdsRef.current;
    if (pending.length === 0 || !engineRef.current) return;
    unseenPeerMsgIdsRef.current = [];
    engineRef.current.sendMessagesSeen(pending);
  }, []);

  const scheduleSeenFlush = useCallback(
    (delayMs = 220) => {
      if (typeof document !== 'undefined' && document.visibilityState !== 'visible') {
        return;
      }
      if (seenFlushTimerRef.current) clearTimeout(seenFlushTimerRef.current);
      seenFlushTimerRef.current = setTimeout(() => {
        flushPendingSeen();
      }, delayMs);
    },
    [flushPendingSeen]
  );

  // Persist active chat snapshot to tab-scoped sessionStorage for refresh-safe restore
  useEffect(() => {
    if (phase === 'connected' && peer) {
      writeActiveChatSnapshot({
        roomId: peer.roomId,
        peer,
        messages: messages.slice(-80),
        myBadge: activeBadgeRef.current,
        myFilter: activeFilterRef.current,
        myMood: activeMoodRef.current,
        myTicket: activeTicketRef.current,
        chatBackgroundId,
        savedAt: Date.now(),
      });
    }
  }, [phase, peer, messages, chatBackgroundId]);

  // Keep snapshot timestamp fresh during active chat so reloads always find a valid window
  useEffect(() => {
    if (phase !== 'connected' || !peer) return;
    const interval = setInterval(() => {
      writeActiveChatSnapshot({
        roomId: peer.roomId,
        peer,
        messages: messages.slice(-80),
        myBadge: activeBadgeRef.current,
        myFilter: activeFilterRef.current,
        myMood: activeMoodRef.current,
        myTicket: activeTicketRef.current,
        chatBackgroundId,
        savedAt: Date.now(),
      });
    }, 5000);
    return () => clearInterval(interval);
  }, [phase, peer, messages, chatBackgroundId]);

  // Verify peer's server-signed verified ticket (anti-spoofing)
  const verifyPeerTicketIfClaimed = useCallback(async (matchedPeer: MatchedPeerInfo) => {
    if (matchedPeer.badge !== 'verified') return;
    if (!matchedPeer.ticket) {
      setPeer((prev) =>
        prev && prev.sessionId === matchedPeer.sessionId ? { ...prev, badge: 'guest' } : prev
      );
      return;
    }
    try {
      const res = await fetch('/api/session/check-ticket', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId: matchedPeer.sessionId,
          ticket: matchedPeer.ticket,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as { verified?: boolean };
        if (data.verified === false) {
          setPeer((prev) =>
            prev && prev.sessionId === matchedPeer.sessionId ? { ...prev, badge: 'guest' } : prev
          );
        }
      }
    } catch {
      // Fail open on transient network glitch so valid chats aren't broken
    }
  }, []);

  // 1. FingerprintJS + Server-Side Ban Check + Lobby Presence + Refresh-Safe Restore
  useEffect(() => {
    let cancelled = false;
    const sid = getOrCreateTabSessionId();
    tabSessionIdRef.current = sid;
    setTabSessionId(sid);

    async function runBanCheck(): Promise<boolean> {
      try {
        const vid = await resolveVisitorId();
        if (cancelled) return false;
        visitorIdRef.current = vid;

        const res = await fetch('/api/ban/check', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ visitorId: vid }),
        });
        if (res.ok) {
          const data = (await res.json()) as BanState & { deviceHash?: string };
          if (cancelled) return Boolean(data.isBanned);
          if (data.deviceHash) {
            deviceHashRef.current = data.deviceHash;
            engineRef.current?.setDeviceHash(data.deviceHash);
          }
          const banned = Boolean(data.isBanned);
          setBanState({
            isBanned: banned,
            banType: data.banType ?? 'none',
            banReason: data.banReason ?? null,
            bannedUntil: data.bannedUntil ?? null,
            strikeCount: Number(data.strikeCount ?? 0),
          });
          if (banned) {
            clearActiveChatSnapshot();
            void engineRef.current?.destroy(false);
            engineRef.current = null;
          }
          return banned;
        }
      } catch {
        // Keep functional if ban check temporarily unreachable
      } finally {
        if (!cancelled) setCheckingBan(false);
      }
      return false;
    }

    async function boot() {
      // Launch server ban check in parallel WITHOUT blocking WebSocket warm-up or UI interaction
      const banPromise = runBanCheck();
      banCheckPromiseRef.current = banPromise;

      const supabase = getSupabaseRealtimeClient();
      if (!supabase || cancelled) return;

      const engine = new MatchmakingEngine(
        supabase,
        {
          onOnlineCountChange: (count) => {
            if (!cancelled) setOnlineCount(count);
          },
          onMatched: (matchedPeer) => {
            if (cancelled) return;
            lastPeerMsgAtRef.current = 0;
            lastTypingStateRef.current = false;
            lastTypingEmitAtRef.current = 0;
            recentSelfTextsRef.current = [];
            recentPeerTextsRef.current = [];
            unseenPeerMsgIdsRef.current = [];
            setReconnecting(false);
            setMoodRelaxed(false);
            setMessages([]);
            setPeerTyping(false);
            setLastGameEvent(null);
            setChatBackgroundId(readSavedChatBackground());
            setPeer(matchedPeer);
            setPhase('connected');
            playMatchSound(soundEnabledRef.current);
            void verifyPeerTicketIfClaimed(matchedPeer);
          },
          onMessage: (packet) => {
            if (cancelled) return;
            const check = inspectMessage(packet.text, {
              lastSentAt: lastPeerMsgAtRef.current,
              minIntervalMs: 850,
              recentMessages: recentPeerTextsRef.current,
            });
            if (!check.allowed) {
              return;
            }
            lastPeerMsgAtRef.current = Date.now();
            recentPeerTextsRef.current = [...recentPeerTextsRef.current.slice(-2), packet.text];

            const incomingId = packet.id || generateEphemeralId();
            const nowBn = formatNowBengali();
            const replyTo: ReplySnapshot | undefined = packet.replyTo
              ? {
                  id: packet.replyTo.id,
                  sender:
                    packet.replyTo.senderSessionId === tabSessionIdRef.current ? 'self' : 'peer',
                  text: packet.replyTo.text.slice(0, 140),
                }
              : undefined;

            setMessages((prev) => [
              ...prev.map((m) =>
                m.sender === 'self' && m.status !== 'seen'
                  ? { ...m, status: 'seen' as const, seenTimeBn: m.seenTimeBn ?? nowBn }
                  : m
              ),
              {
                id: incomingId,
                sender: 'peer',
                text: packet.text.trim(),
                timeBn: nowBn,
                ...(replyTo ? { replyTo } : {}),
              },
            ]);

            playMessageSound(soundEnabledRef.current);

            if (packet.id) {
              unseenPeerMsgIdsRef.current.push(packet.id);
              scheduleSeenFlush(220);
            }
          },
          onMessagesSeen: (packet) => {
            if (cancelled) return;
            const seenSet = new Set(packet.messageIds);
            const nowBn = formatNowBengali();

            setMessages((prev) => {
              let maxSeenIdx = -1;
              for (let i = 0; i < prev.length; i++) {
                if (prev[i].sender === 'self' && seenSet.has(prev[i].id)) {
                  maxSeenIdx = i;
                }
              }
              if (maxSeenIdx === -1) return prev;

              let changed = false;
              const next = prev.map((m, idx) => {
                if (m.sender === 'self' && idx <= maxSeenIdx && m.status !== 'seen') {
                  changed = true;
                  return { ...m, status: 'seen' as const, seenTimeBn: m.seenTimeBn ?? nowBn };
                }
                return m;
              });
              return changed ? next : prev;
            });
          },
          onMessageReaction: (packet) => {
            if (cancelled) return;
            setMessages((prev) =>
              prev.map((m) => {
                if (m.id !== packet.messageId) return m;
                const nextReactions = { ...(m.reactions ?? {}) };
                if (packet.emoji) {
                  nextReactions.peer = packet.emoji;
                } else {
                  delete nextReactions.peer;
                }
                return { ...m, reactions: nextReactions };
              })
            );
          },
          onGameEvent: (packet) => {
            if (cancelled) return;
            gameSeqRef.current += 1;
            setLastGameEvent({ seq: gameSeqRef.current, packet });
            playGameSound(soundEnabledRef.current);
          },
          onThemeChange: (packet) => {
            if (cancelled || !isValidChatBackgroundId(packet.themeId)) return;
            setChatBackgroundId(packet.themeId);
            const preset = getChatBackgroundPreset(packet.themeId);
            showToast(`সঙ্গী চ্যাটের থিম বদলে “${preset.title}” করেছে ✨`, 'success');
          },
          onPeerTyping: (typing) => {
            if (!cancelled) setPeerTyping(typing);
          },
          onPeerDisconnected: () => {
            if (!cancelled) {
              clearActiveChatSnapshot();
              setReconnecting(false);
              setPeerTyping(false);
              setPhase('disconnected');
            }
          },
          onMoodRelaxed: () => {
            if (!cancelled) {
              setActiveMood('any');
              activeMoodRef.current = 'any';
              setMoodRelaxed(true);
            }
          },
        },
        sid
      );

      engineRef.current = engine;
      engine.setBlockedPeers(readBlockedPeerHashes());

      // Connect WebSocket immediately in parallel with ban check!
      await engine.connectLobby(deviceHashRef.current);
      if (cancelled) return;

      // Attempt refresh-safe session restore if tab reloaded mid-chat (< 24s ago)
      const stored = readActiveChatSnapshot();
      if (stored && !cancelled) {
        const isBanned = await banPromise;
        if (isBanned || cancelled || !engineRef.current) return;

        activeBadgeRef.current = stored.myBadge;
        activeFilterRef.current = stored.myFilter;
        activeMoodRef.current = stored.myMood;
        activeTicketRef.current = stored.myTicket;
        setActiveMood(stored.myMood);
        if (stored.chatBackgroundId && isValidChatBackgroundId(stored.chatBackgroundId)) {
          setChatBackgroundId(stored.chatBackgroundId);
        }
        setPeer(stored.peer);
        setMessages(stored.messages);
        setPhase('connected');
        setReconnecting(true);

        const rejoined = await engineRef.current.rejoinRoom(
          stored.peer,
          stored.myBadge,
          stored.myFilter,
          deviceHashRef.current,
          stored.myTicket
        );
        if (!cancelled) {
          setReconnecting(false);
          if (rejoined) {
            showToast(BN_COPY.chat.reconnectedToast, 'success');
          }
        }
      }
    }

    void boot();

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        flushPendingSeen();
      } else if (lastTypingStateRef.current && engineRef.current) {
        lastTypingStateRef.current = false;
        lastTypingEmitAtRef.current = 0;
        engineRef.current.sendTyping(false);
      }
    };

    const handlePageExit = () => {
      // Do NOT send PEER_LEFT on reload/pagehide so refresh-safe rejoin has a 24s grace window
      void engineRef.current?.destroy(false);
    };
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);
    window.addEventListener('focus', handleVisibilityOrFocus);
    window.addEventListener('pagehide', handlePageExit);
    window.addEventListener('beforeunload', handlePageExit);

    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
      window.removeEventListener('focus', handleVisibilityOrFocus);
      window.removeEventListener('pagehide', handlePageExit);
      window.removeEventListener('beforeunload', handlePageExit);
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      if (seenFlushTimerRef.current) clearTimeout(seenFlushTimerRef.current);
      if (mockSearchTimerRef.current) clearTimeout(mockSearchTimerRef.current);
      if (mockSeenTimerRef.current) clearTimeout(mockSeenTimerRef.current);
      if (mockReplyTimerRef.current) clearTimeout(mockReplyTimerRef.current);
      if (mockGameTimerRef.current) clearTimeout(mockGameTimerRef.current);
      void engineRef.current?.destroy(false);
      engineRef.current = null;
    };
  }, [flushPendingSeen, scheduleSeenFlush, showToast, verifyPeerTicketIfClaimed]);

  const clearMockTimers = useCallback(() => {
    if (mockSearchTimerRef.current) {
      clearTimeout(mockSearchTimerRef.current);
      mockSearchTimerRef.current = null;
    }
    if (mockSeenTimerRef.current) {
      clearTimeout(mockSeenTimerRef.current);
      mockSeenTimerRef.current = null;
    }
    if (mockReplyTimerRef.current) {
      clearTimeout(mockReplyTimerRef.current);
      mockReplyTimerRef.current = null;
    }
    if (mockGameTimerRef.current) {
      clearTimeout(mockGameTimerRef.current);
      mockGameTimerRef.current = null;
    }
  }, []);

  const resetRoomRefs = useCallback(() => {
    if (seenFlushTimerRef.current) {
      clearTimeout(seenFlushTimerRef.current);
      seenFlushTimerRef.current = null;
    }
    unseenPeerMsgIdsRef.current = [];
    lastTypingStateRef.current = false;
    lastTypingEmitAtRef.current = 0;
  }, []);

  const startSearch = useCallback(
    async (
      badge: UserBadge,
      filterPreference: FilterPreference,
      mood: ChatMood = 'any',
      ticket?: string
    ) => {
      if (banState.isBanned) return;
      clearMockTimers();
      clearActiveChatSnapshot();
      resetRoomRefs();

      const safeFilter: FilterPreference = badge === 'verified' ? filterPreference : 'everyone';
      activeBadgeRef.current = badge;
      activeFilterRef.current = safeFilter;
      activeMoodRef.current = mood;
      if (ticket !== undefined) {
        activeTicketRef.current = ticket;
      } else if (badge !== 'verified') {
        activeTicketRef.current = undefined;
      }

      setActiveMood(mood);
      setMoodRelaxed(false);
      setReconnecting(false);
      setPeer(null);
      setPeerTyping(false);
      setLastGameEvent(null);
      setMessages([]);
      recentSelfTextsRef.current = [];
      recentPeerTextsRef.current = [];
      setPhase('searching');

      // Ensure background ban check resolved (capped at 2s max so slow network never stalls UI)
      if (banCheckPromiseRef.current) {
        const banned = await Promise.race([
          banCheckPromiseRef.current,
          new Promise<boolean>((resolve) => setTimeout(() => resolve(false), 2000)),
        ]);
        if (banned) {
          setPhase('idle');
          return;
        }
      }

      // Live Supabase Realtime Presence Matchmaking
      if (engineRef.current) {
        await engineRef.current.startSearching(badge, safeFilter, deviceHashRef.current, {
          mood,
          ticket: activeTicketRef.current,
        });
        return;
      }

      // Local Preview Mode fallback when NEXT_PUBLIC_SUPABASE_URL is not configured yet
      mockSearchTimerRef.current = setTimeout(() => {
        mockSeedRef.current += 1;
        const seed = mockSeedRef.current;
        const mockBadge: UserBadge =
          safeFilter === 'verified_only'
            ? 'verified'
            : seed % 2 === 1
              ? 'verified'
              : 'guest';
        const mockHash = `${seed.toString(16).padStart(64, 'a')}`;

        setPeer({
          sessionId: `preview-peer-${seed}`,
          badge: mockBadge,
          deviceHash: mockHash,
          roomId: `room_preview_${seed}`,
          mood,
        });
        setMessages([
          {
            id: `preview-open-${seed}`,
            sender: 'peer',
            text: MOCK_OPENERS[seed % MOCK_OPENERS.length],
            timeBn: formatNowBengali(),
          },
        ]);
        setPhase('connected');
        playMatchSound(soundEnabledRef.current);
      }, 1550);
    },
    [banState.isBanned, clearMockTimers, resetRoomRefs]
  );

  const relaxMood = useCallback(async () => {
    setActiveMood('any');
    activeMoodRef.current = 'any';
    setMoodRelaxed(true);
    if (engineRef.current) {
      await engineRef.current.relaxMoodNow();
    }
  }, []);

  const cancelSearch = useCallback(async () => {
    clearMockTimers();
    clearActiveChatSnapshot();
    resetRoomRefs();
    setMoodRelaxed(false);
    setPhase('idle');
    if (engineRef.current) {
      await engineRef.current.cancelSearching();
    }
  }, [clearMockTimers, resetRoomRefs]);

  const endChat = useCallback(async () => {
    clearMockTimers();
    clearActiveChatSnapshot();
    resetRoomRefs();
    setReconnecting(false);
    setPeerTyping(false);
    setPeer(null);
    setLastGameEvent(null);
    setMessages([]);
    setPhase('idle');
    if (engineRef.current) {
      await engineRef.current.leaveRoom('exit');
    }
  }, [clearMockTimers, resetRoomRefs]);

  const nextStranger = useCallback(async () => {
    clearMockTimers();
    clearActiveChatSnapshot();
    resetRoomRefs();
    setReconnecting(false);
    setPeerTyping(false);
    if (engineRef.current) {
      await engineRef.current.leaveRoom('skip');
    }
    await startSearch(
      activeBadgeRef.current,
      activeFilterRef.current,
      activeMoodRef.current,
      activeTicketRef.current
    );
  }, [clearMockTimers, resetRoomRefs, startSearch]);

  const triggerBanStrike = useCallback(async (severity: 'mild' | 'severe') => {
    const vid = visitorIdRef.current;
    if (!vid) return null;

    try {
      const res = await fetch('/api/ban/trigger', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ visitorId: vid, severity }),
      });
      if (!res.ok) return null;
      const data = (await res.json()) as BanState;
      setBanState({
        isBanned: Boolean(data.isBanned),
        banType: data.banType ?? 'none',
        banReason: data.banReason ?? null,
        bannedUntil: data.bannedUntil ?? null,
        strikeCount: Number(data.strikeCount ?? 0),
      });
      return data;
    } catch {
      return null;
    }
  }, []);

  const sendMessage = useCallback(
    async (rawText: string, replyTo?: ReplySnapshot): Promise<boolean> => {
      if (phase !== 'connected' || banState.isBanned) return false;

      const check = inspectMessage(rawText, {
        lastSentAt: lastSentAtRef.current,
        recentMessages: recentSelfTextsRef.current,
      });

      if (!check.allowed) {
        if (check.severity === 'severe') {
          clearMockTimers();
          clearActiveChatSnapshot();
          setPhase('idle');
          setPeer(null);
          setMessages([]);
          if (engineRef.current) {
            await engineRef.current.leaveRoom('banned');
          }
          await triggerBanStrike('severe');
          return false;
        }

        if (check.severity === 'mild') {
          const strikeResult = await triggerBanStrike('mild');
          if (strikeResult?.isBanned) {
            clearMockTimers();
            clearActiveChatSnapshot();
            setPhase('idle');
            setPeer(null);
            setMessages([]);
            if (engineRef.current) {
              await engineRef.current.leaveRoom('banned');
            }
            return false;
          }

          const count = strikeResult?.strikeCount ?? Math.min(banState.strikeCount + 1, 3);
          const warningMsg =
            count >= 3
              ? 'চূড়ান্ত সতর্কবার্তা (৩/৩): পরবর্তীবার অশালীন শব্দ ব্যবহার করলে আপনার ডিভাইস ১২–২৪ ঘণ্টার জন্য ব্লক হবে।'
              : `সতর্কবার্তা (${toBengaliDigits(count)}/৩): অনুগ্রহ করে শালীন ভাষা ব্যবহার করুন। ৪র্থ বার নিয়ম ভাঙলে ডিভাইস ১২–২৪ ঘণ্টার জন্য ব্লক হবে।`;
          showToast(warningMsg, 'warning');
          return false;
        }

        if (check.warningBn) {
          showToast(check.warningBn, 'warning');
        }
        return false;
      }

      const trimmed = rawText.trim();
      const msgId = generateEphemeralId();
      lastSentAtRef.current = Date.now();
      recentSelfTextsRef.current = [...recentSelfTextsRef.current.slice(-2), trimmed];

      const cleanReply: ReplySnapshot | undefined = replyTo
        ? {
            id: replyTo.id,
            sender: replyTo.sender,
            text: replyTo.text.slice(0, 140),
          }
        : undefined;

      setMessages((prev) => [
        ...prev,
        {
          id: msgId,
          sender: 'self',
          text: trimmed,
          timeBn: formatNowBengali(),
          status: 'sent',
          ...(cleanReply ? { replyTo: cleanReply } : {}),
        },
      ]);

      if (engineRef.current) {
        lastTypingStateRef.current = false;
        lastTypingEmitAtRef.current = 0;
        engineRef.current.sendTyping(false);

        const replyPayload: ChatReplyPayload | undefined = cleanReply
          ? {
              id: cleanReply.id,
              text: cleanReply.text,
              senderSessionId:
                cleanReply.sender === 'self'
                  ? tabSessionIdRef.current
                  : (peer?.sessionId ?? 'peer'),
            }
          : undefined;

        await engineRef.current.sendChatMessage(msgId, trimmed, replyPayload);
        return true;
      }

      // Local Preview Mode organic mock seen + typing + reply
      if (mockSeenTimerRef.current) clearTimeout(mockSeenTimerRef.current);
      if (mockReplyTimerRef.current) clearTimeout(mockReplyTimerRef.current);

      mockSeenTimerRef.current = setTimeout(() => {
        const seenAtBn = formatNowBengali();
        setMessages((prev) =>
          prev.map((m) =>
            m.sender === 'self' && m.status !== 'seen'
              ? { ...m, status: 'seen', seenTimeBn: m.seenTimeBn ?? seenAtBn }
              : m
          )
        );
        setPeerTyping(true);
      }, 550);

      mockReplyTimerRef.current = setTimeout(() => {
        setPeerTyping(false);
        setMessages((prev) => [
          ...prev,
          {
            id: `preview-reply-${Date.now()}`,
            sender: 'peer',
            text: MOCK_REPLIES[prev.length % MOCK_REPLIES.length],
            timeBn: formatNowBengali(),
          },
        ]);
        playMessageSound(soundEnabledRef.current);
      }, 1750);
      return true;
    },
    [
      banState.isBanned,
      banState.strikeCount,
      clearMockTimers,
      peer?.sessionId,
      phase,
      showToast,
      triggerBanStrike,
    ]
  );

  const reactToMessage = useCallback(
    (messageId: string, emoji: string) => {
      if (phase !== 'connected') return;
      let nextEmoji: string | null = emoji;

      setMessages((prev) =>
        prev.map((m) => {
          if (m.id !== messageId) return m;
          const currentSelf = m.reactions?.self;
          nextEmoji = currentSelf === emoji ? null : emoji;
          const nextReactions = { ...(m.reactions ?? {}) };
          if (nextEmoji) {
            nextReactions.self = nextEmoji;
          } else {
            delete nextReactions.self;
          }
          return { ...m, reactions: nextReactions };
        })
      );

      if (engineRef.current) {
        engineRef.current.sendMessageReaction(messageId, nextEmoji);
      }
    },
    [phase]
  );

  const sendGameEvent = useCallback(
    (game: MiniGameId, action: string, payload?: Record<string, unknown>) => {
      if (phase !== 'connected') return;

      if (engineRef.current) {
        engineRef.current.sendGameEvent(game, action, payload);
        return;
      }

      // Preview-mode lightweight bot response for mini games
      if (mockGameTimerRef.current) clearTimeout(mockGameTimerRef.current);
      if (game === 'ttt' && action === 'move' && Array.isArray(payload?.board)) {
        const board = [...(payload.board as Array<'X' | 'O' | null>)];
        const emptyIndices = board
          .map((cell, i) => (cell === null ? i : -1))
          .filter((i) => i !== -1);
        if (emptyIndices.length > 0) {
          const pick = emptyIndices[Math.floor(Math.random() * emptyIndices.length)];
          mockGameTimerRef.current = setTimeout(() => {
            gameSeqRef.current += 1;
            setLastGameEvent({
              seq: gameSeqRef.current,
              packet: {
                from: peer?.sessionId ?? 'preview-peer',
                game: 'ttt',
                action: 'move',
                payload: { index: pick, symbol: 'O' },
                ts: Date.now(),
              },
            });
            playGameSound(soundEnabledRef.current);
          }, 600);
        }
      } else if (game === 'this_or_that' && action === 'pick' && typeof payload?.questionIdx === 'number') {
        const qIdx = payload.questionIdx;
        mockGameTimerRef.current = setTimeout(() => {
          gameSeqRef.current += 1;
          setLastGameEvent({
            seq: gameSeqRef.current,
            packet: {
              from: peer?.sessionId ?? 'preview-peer',
              game: 'this_or_that',
              action: 'pick',
              payload: { questionIdx: qIdx, choice: Math.random() > 0.45 ? 'a' : 'b' },
              ts: Date.now(),
            },
          });
          playGameSound(soundEnabledRef.current);
        }, 700);
      }
    },
    [peer?.sessionId, phase]
  );

  const notifyTyping = useCallback(
    (isTyping: boolean) => {
      if (phase !== 'connected' || !engineRef.current) return;
      const now = Date.now();
      if (isTyping) {
        if (lastTypingStateRef.current && now - lastTypingEmitAtRef.current < 1100) return;
        lastTypingStateRef.current = true;
        lastTypingEmitAtRef.current = now;
        engineRef.current.sendTyping(true);
      } else {
        if (!lastTypingStateRef.current) return;
        lastTypingStateRef.current = false;
        lastTypingEmitAtRef.current = 0;
        engineRef.current.sendTyping(false);
      }
    },
    [phase]
  );

  const blockPeer = useCallback(async () => {
    const targetHash = peer?.deviceHash;
    const targetSid = peer?.sessionId;
    persistBlockedPeerHash(targetHash);
    engineRef.current?.addBlockedPeer(targetHash, targetSid);

    clearMockTimers();
    clearActiveChatSnapshot();
    resetRoomRefs();
    setReconnecting(false);
    setPeerTyping(false);
    if (engineRef.current) {
      await engineRef.current.leaveRoom('skip');
    }
    showToast('ব্যবহারকারীকে ব্লক করা হয়েছে। নতুন সঙ্গীর খোঁজ করা হচ্ছে...', 'success');
    await startSearch(
      activeBadgeRef.current,
      activeFilterRef.current,
      activeMoodRef.current,
      activeTicketRef.current
    );
  }, [clearMockTimers, peer?.deviceHash, peer?.sessionId, resetRoomRefs, showToast, startSearch]);

  const reportPeer = useCallback(
    async (reason: string) => {
      const targetHash = peer?.deviceHash;
      const targetSid = peer?.sessionId;
      const vid = visitorIdRef.current;

      // Also permanently block the reported peer locally so they never re-match
      persistBlockedPeerHash(targetHash);
      engineRef.current?.addBlockedPeer(targetHash, targetSid);

      if (vid && targetHash && /^[0-9a-f]{64}$/.test(targetHash)) {
        try {
          await fetch('/api/ban/report', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              visitorId: vid,
              reportedDeviceHash: targetHash,
              reason,
            }),
          });
        } catch {
          // Best effort
        }
      }

      clearMockTimers();
      clearActiveChatSnapshot();
      resetRoomRefs();
      setPeerTyping(false);
      setPhase('disconnected');
      if (engineRef.current) {
        await engineRef.current.leaveRoom('exit');
      }
      showToast(BN_COPY.reportModal.submittedToast, 'success');
    },
    [clearMockTimers, peer?.deviceHash, resetRoomRefs, showToast]
  );

  // Preview-mode helpers (no-op in live Supabase mode)
  const previewToggleTyping = useCallback(() => {
    if (isRealtimeEnabled) return;
    setPhase('connected');
    setPeerTyping((v) => !v);
  }, [isRealtimeEnabled]);

  const previewToggleDisconnected = useCallback(() => {
    if (isRealtimeEnabled) return;
    setPeerTyping(false);
    setPhase((p) => (p === 'disconnected' ? 'connected' : 'disconnected'));
  }, [isRealtimeEnabled]);

  const previewTogglePeerBadge = useCallback(() => {
    if (isRealtimeEnabled) return;
    setPeer((prev) =>
      prev ? { ...prev, badge: prev.badge === 'verified' ? 'guest' : 'verified' } : prev
    );
  }, [isRealtimeEnabled]);

  return {
    isRealtimeEnabled,
    tabSessionId,
    checkingBan,
    banState,
    onlineCount,
    phase,
    reconnecting,
    peer,
    activeMood,
    moodRelaxed,
    messages,
    peerTyping,
    toast,
    soundEnabled,
    chatBackgroundId,
    lastGameEvent,
    toggleSound,
    changeChatBackground,
    showToast,
    dismissToast,
    startSearch,
    relaxMood,
    cancelSearch,
    sendMessage,
    reactToMessage,
    sendGameEvent,
    notifyTyping,
    nextStranger,
    endChat,
    blockPeer,
    reportPeer,
    previewToggleTyping,
    previewToggleDisconnected,
    previewTogglePeerBadge,
  };
}
