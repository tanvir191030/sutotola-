'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import FingerprintJS from '@fingerprintjs/fingerprintjs';
import {
  MatchmakingEngine,
  generateEphemeralId,
  type FilterPreference,
  type MatchedPeerInfo,
  type UserBadge,
} from '@/lib/matchmaking';
import { inspectMessage } from '@/lib/securityFilter';
import {
  getSupabaseRealtimeClient,
  isSupabaseRealtimeConfigured,
} from '@/lib/supabase/client';
import { BN_COPY, toBengaliDigits } from '@/lib/i18n/bn';

export type ChatLifecyclePhase = 'idle' | 'searching' | 'connected' | 'disconnected';

export interface EphemeralChatMessage {
  id: string;
  sender: 'self' | 'peer';
  text: string;
  timeBn: string;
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

const FALLBACK_VISITOR_STORAGE = 'butex_ephemeral_fp_v1';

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

async function resolveVisitorId(): Promise<string> {
  try {
    const fp = await FingerprintJS.load();
    const res = await fp.get();
    if (res.visitorId && res.visitorId.length >= 8) {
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
  const [peer, setPeer] = useState<MatchedPeerInfo | null>(null);
  const [messages, setMessages] = useState<EphemeralChatMessage[]>([]);
  const [peerTyping, setPeerTyping] = useState(false);
  const [toast, setToast] = useState<ChatToast | null>(null);

  const visitorIdRef = useRef<string>('');
  const deviceHashRef = useRef<string>('');
  const engineRef = useRef<MatchmakingEngine | null>(null);

  const activeBadgeRef = useRef<UserBadge>('guest');
  const activeFilterRef = useRef<FilterPreference>('everyone');

  const lastSentAtRef = useRef<number>(0);
  const lastPeerMsgAtRef = useRef<number>(0);
  const lastTypingEmitAtRef = useRef<number>(0);
  const recentSelfTextsRef = useRef<string[]>([]);
  const recentPeerTextsRef = useRef<string[]>([]);

  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mockSearchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mockReplyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mockSeedRef = useRef<number>(0);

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

  // 1. FingerprintJS + Server-Side Ban Check + Lobby Presence Initialization
  useEffect(() => {
    let cancelled = false;

    async function boot() {
      const vid = await resolveVisitorId();
      if (cancelled) return;
      visitorIdRef.current = vid;

      try {
        const res = await fetch('/api/ban/check', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ visitorId: vid }),
        });
        if (res.ok) {
          const data = (await res.json()) as BanState & { deviceHash?: string };
          if (cancelled) return;
          if (data.deviceHash) deviceHashRef.current = data.deviceHash;
          setBanState({
            isBanned: Boolean(data.isBanned),
            banType: data.banType ?? 'none',
            banReason: data.banReason ?? null,
            bannedUntil: data.bannedUntil ?? null,
            strikeCount: Number(data.strikeCount ?? 0),
          });
          if (data.isBanned) {
            setCheckingBan(false);
            return;
          }
        }
      } catch {
        // Keep functional if ban check temporarily unreachable
      }

      setCheckingBan(false);

      // Initialize Supabase Realtime Matchmaking Engine when env vars are present
      const supabase = getSupabaseRealtimeClient();
      if (!supabase || cancelled) return;

      const engine = new MatchmakingEngine(supabase, {
        onOnlineCountChange: (count) => {
          if (!cancelled) setOnlineCount(count);
        },
        onMatched: (matchedPeer) => {
          if (cancelled) return;
          lastPeerMsgAtRef.current = 0;
          recentSelfTextsRef.current = [];
          recentPeerTextsRef.current = [];
          setMessages([]);
          setPeerTyping(false);
          setPeer(matchedPeer);
          setPhase('connected');
        },
        onMessage: (packet) => {
          if (cancelled) return;
          // Zero-trust receiver-side security filter (blocks tampered DevTools clients)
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

          setMessages((prev) => [
            ...prev,
            {
              id: packet.id || generateEphemeralId(),
              sender: 'peer',
              text: packet.text.trim(),
              timeBn: formatNowBengali(),
            },
          ]);
        },
        onPeerTyping: (typing) => {
          if (!cancelled) setPeerTyping(typing);
        },
        onPeerDisconnected: () => {
          if (!cancelled) {
            setPeerTyping(false);
            setPhase('disconnected');
          }
        },
      });

      engineRef.current = engine;
      await engine.connectLobby(deviceHashRef.current);
    }

    void boot();

    const handlePageExit = () => {
      void engineRef.current?.destroy();
    };
    window.addEventListener('pagehide', handlePageExit);
    window.addEventListener('beforeunload', handlePageExit);

    return () => {
      cancelled = true;
      window.removeEventListener('pagehide', handlePageExit);
      window.removeEventListener('beforeunload', handlePageExit);
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      if (mockSearchTimerRef.current) clearTimeout(mockSearchTimerRef.current);
      if (mockReplyTimerRef.current) clearTimeout(mockReplyTimerRef.current);
      void engineRef.current?.destroy();
      engineRef.current = null;
    };
  }, []);

  const clearMockTimers = useCallback(() => {
    if (mockSearchTimerRef.current) {
      clearTimeout(mockSearchTimerRef.current);
      mockSearchTimerRef.current = null;
    }
    if (mockReplyTimerRef.current) {
      clearTimeout(mockReplyTimerRef.current);
      mockReplyTimerRef.current = null;
    }
  }, []);

  const startSearch = useCallback(
    async (badge: UserBadge, filterPreference: FilterPreference) => {
      if (banState.isBanned) return;
      clearMockTimers();

      const safeFilter: FilterPreference = badge === 'verified' ? filterPreference : 'everyone';
      activeBadgeRef.current = badge;
      activeFilterRef.current = safeFilter;

      setPeer(null);
      setPeerTyping(false);
      setMessages([]);
      recentSelfTextsRef.current = [];
      recentPeerTextsRef.current = [];
      setPhase('searching');

      // Live Supabase Realtime Presence Matchmaking
      if (engineRef.current) {
        await engineRef.current.startSearching(badge, safeFilter, deviceHashRef.current);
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
      }, 1550);
    },
    [banState.isBanned, clearMockTimers]
  );

  const cancelSearch = useCallback(async () => {
    clearMockTimers();
    setPhase('idle');
    if (engineRef.current) {
      await engineRef.current.cancelSearching();
    }
  }, [clearMockTimers]);

  const endChat = useCallback(async () => {
    clearMockTimers();
    setPeerTyping(false);
    setPeer(null);
    setMessages([]);
    setPhase('idle');
    if (engineRef.current) {
      await engineRef.current.leaveRoom('exit');
    }
  }, [clearMockTimers]);

  const nextStranger = useCallback(async () => {
    clearMockTimers();
    setPeerTyping(false);
    if (engineRef.current) {
      await engineRef.current.leaveRoom('skip');
    }
    await startSearch(activeBadgeRef.current, activeFilterRef.current);
  }, [clearMockTimers, startSearch]);

  const triggerBanStrike = useCallback(
    async (severity: 'mild' | 'severe') => {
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
    },
    []
  );

  const sendMessage = useCallback(
    async (rawText: string): Promise<boolean> => {
      if (phase !== 'connected' || banState.isBanned) return false;

      const check = inspectMessage(rawText, {
        lastSentAt: lastSentAtRef.current,
        recentMessages: recentSelfTextsRef.current,
      });

      if (!check.allowed) {
        if (check.severity === 'severe') {
          // Tier 2: Immediately disconnect + instant device ban
          clearMockTimers();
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
          // Tier 1: Block message, record strike; 3rd strike disconnects and bans device
          const strikeResult = await triggerBanStrike('mild');
          if (strikeResult?.isBanned) {
            clearMockTimers();
            setPhase('idle');
            setPeer(null);
            setMessages([]);
            if (engineRef.current) {
              await engineRef.current.leaveRoom('banned');
            }
            return false;
          }

          const count = strikeResult?.strikeCount ?? Math.min(banState.strikeCount + 1, 2);
          const warningMsg =
            count >= 2
              ? 'চূড়ান্ত সতর্কবার্তা (২/২): পরবর্তীবার অশালীন শব্দ ব্যবহার করলে আপনার ডিভাইস ২৪ ঘণ্টার জন্য ব্যান হবে।'
              : 'সতর্কবার্তা (১/২): অনুগ্রহ করে শালীন ভাষা ব্যবহার করুন। ৩য় বার নিয়ম ভাঙলে ডিভাইস ব্যান হবে।';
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

      // Optimistically render clean text message locally (zero DB persistence)
      setMessages((prev) => [
        ...prev,
        {
          id: msgId,
          sender: 'self',
          text: trimmed,
          timeBn: formatNowBengali(),
        },
      ]);

      if (engineRef.current) {
        engineRef.current.sendTyping(false);
        await engineRef.current.sendChatMessage(msgId, trimmed);
        return true;
      }

      // Local Preview Mode organic mock reply when Supabase isn't configured
      if (mockReplyTimerRef.current) clearTimeout(mockReplyTimerRef.current);
      setPeerTyping(true);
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
      }, 1200);
      return true;
    },
    [banState.isBanned, banState.strikeCount, clearMockTimers, phase, showToast, triggerBanStrike]
  );

  const notifyTyping = useCallback(
    (isTyping: boolean) => {
      if (phase !== 'connected' || !engineRef.current) return;
      const now = Date.now();
      if (isTyping && now - lastTypingEmitAtRef.current < 1200) return;
      lastTypingEmitAtRef.current = now;
      engineRef.current.sendTyping(isTyping);
    },
    [phase]
  );

  const reportPeer = useCallback(
    async (reason: string) => {
      const targetHash = peer?.deviceHash;
      const vid = visitorIdRef.current;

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
      setPeerTyping(false);
      setPhase('disconnected');
      if (engineRef.current) {
        await engineRef.current.leaveRoom('exit');
      }
      showToast(BN_COPY.reportModal.submittedToast, 'success');
    },
    [clearMockTimers, peer?.deviceHash, showToast]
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
    checkingBan,
    banState,
    onlineCount,
    phase,
    peer,
    messages,
    peerTyping,
    toast,
    showToast,
    dismissToast,
    startSearch,
    cancelSearch,
    sendMessage,
    notifyTyping,
    nextStranger,
    endChat,
    reportPeer,
    previewToggleTyping,
    previewToggleDisconnected,
    previewTogglePeerBadge,
  };
}
