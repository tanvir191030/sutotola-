'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  BadgeCheck,
  CheckCircle2,
  GraduationCap,
  ShieldCheck,
  Sparkles,
  UserRound,
  X,
} from 'lucide-react';
import { ButexCampusScene } from '@/components/campus/ButexCampusScene';
import { BannedScreen } from '@/components/chat/BannedScreen';
import { ChatScreen } from '@/components/chat/ChatScreen';
import { SearchingOverlay } from '@/components/chat/SearchingOverlay';
import { TopBar } from '@/components/landing/TopBar';
import { useAnonymousChat } from '@/hooks/useAnonymousChat';
import {
  sanitizeStudentIdInput,
  validateButexStudentId,
} from '@/lib/auth/butexId';
import {
  BN_COPY,
  CAMPUS_ONE_LINERS,
  MOOD_LABELS_BN,
  toBengaliDigits,
} from '@/lib/i18n/bn';
import type { ChatMood } from '@/lib/matchmaking';

type EntryTab = 'student' | 'guest';
type MatchFilter = 'verified_only' | 'everyone';

interface EphemeralSession {
  tier: 'verified' | 'guest';
  campusCheckPassed: boolean;
  ticket?: string;
}

const RULES_ACCEPTED_KEY = 'sutotola_rules_ok_v1';
const TAB_SESSION_STORAGE_KEY = 'sutotola_session_v1';

/** Bespoke Flat-Vector Mood Thumbnails (Inspired by Badamtola's 3-Card Row) */
function MoodCardArt({ id }: { id: string }) {
  if (id === 'tong') {
    return (
      <svg viewBox="0 0 120 76" className="h-full w-full" aria-hidden="true">
        <rect width="120" height="76" fill="#f7efe3" />
        {/* Warm wooden tong counter */}
        <rect x="0" y="54" width="120" height="22" fill="#c7956d" />
        <rect x="0" y="54" width="120" height="3.5" fill="#a6744f" />
        {/* Steaming Glass Teacup */}
        <path d="M44 30 H72 L69 54 H47 Z" fill="#fff8ec" stroke="#8a5a3c" strokeWidth="1.8" />
        <path d="M46 37 H70 L68 52 H48 Z" fill="#c87336" />
        <path d="M71 36 H77 C80 36 80 46 76 46 H70" fill="none" stroke="#8a5a3c" strokeWidth="2" />
        {/* Gentle steam curls */}
        <path d="M52 25 C50 20 55 18 53 12 M62 25 C60 19 65 17 63 11" fill="none" stroke="#b07d56" strokeWidth="1.6" strokeLinecap="round" />
        {/* Biscuit beside cup */}
        <ellipse cx="92" cy="52" rx="10" ry="3.5" fill="#e6b87d" stroke="#a6744f" strokeWidth="1.2" />
      </svg>
    );
  }

  if (id === 'field') {
    return (
      <svg viewBox="0 0 120 76" className="h-full w-full" aria-hidden="true">
        <rect width="120" height="76" fill="#fbe0c4" />
        <circle cx="88" cy="24" r="13" fill="#f4693c" opacity="0.88" />
        {/* Mini BUTEX roof silhouette */}
        <rect x="14" y="28" width="46" height="24" fill="#fff5e9" />
        <rect x="61" y="18" width="10" height="34" fill="#0369a1" />
        <rect x="72" y="21" width="18" height="31" fill="#fff5e9" />
        {/* Open Green Field */}
        <rect x="0" y="50" width="120" height="26" fill="#6b9445" />
        {/* Campus bench & ball */}
        <rect x="26" y="53" width="26" height="4" rx="1" fill="#7c4a33" />
        <line x1="30" y1="57" x2="30" y2="64" stroke="#5a3423" strokeWidth="2" />
        <line x1="48" y1="57" x2="48" y2="64" stroke="#5a3423" strokeWidth="2" />
        <circle cx="80" cy="62" r="5" fill="#ffffff" stroke="#1f2937" strokeWidth="1.2" />
      </svg>
    );
  }

  // 'lab' — রাতের পড়া
  return (
    <svg viewBox="0 0 120 76" className="h-full w-full" aria-hidden="true">
      <rect width="120" height="76" fill="#1d2b49" />
      <circle cx="96" cy="16" r="6" fill="#fef08a" opacity="0.85" />
      {/* Desk surface */}
      <rect x="0" y="55" width="120" height="21" fill="#324368" />
      {/* Open Lab Notebook */}
      <path d="M54 38 C44 35 30 35 22 38 V57 C30 54 44 54 54 57 C64 54 78 54 86 57 V38 C78 35 64 35 54 38 Z" fill="#f8fafc" />
      <line x1="54" y1="38" x2="54" y2="57" stroke="#94a3b8" strokeWidth="1.4" />
      <path d="M30 44 H47 M30 49 H47 M61 44 H78 M61 49 H74" stroke="#64748b" strokeWidth="1.4" strokeLinecap="round" />
      {/* Mini Yarn Spool on desk */}
      <rect x="92" y="42" width="12" height="14" rx="1.5" fill="#e07a5f" />
      <rect x="90" y="40" width="16" height="3" rx="1" fill="#fde68a" />
      <rect x="90" y="54" width="16" height="3" rx="1" fill="#fde68a" />
    </svg>
  );
}

export function LandingShell() {
  const [session, setSession] = useState<EphemeralSession | null>(null);
  const [matchFilter, setMatchFilter] = useState<MatchFilter>('verified_only');
  const [selectedMood, setSelectedMood] = useState<ChatMood>('any');

  // Entry & Rules Modals
  const [entryOpen, setEntryOpen] = useState(false);
  const [entryTab, setEntryTab] = useState<EntryTab>('student');
  const [studentIdInput, setStudentIdInput] = useState('');
  const [verifyingId, setVerifyingId] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [selectedCampusOpt, setSelectedCampusOpt] = useState<string | null>(null);

  const [rulesOpen, setRulesOpen] = useState(false);
  const [pendingStart, setPendingStart] = useState<{
    tier: 'verified' | 'guest';
    filter: MatchFilter;
    mood: ChatMood;
    ticket?: string;
  } | null>(null);

  // Rotating relatable BUTEX campus one-liners
  const [jokeIdx, setJokeIdx] = useState(0);

  const chat = useAnonymousChat();

  // Restore ephemeral tab session (needed so refresh-restore renders ChatScreen immediately)
  useEffect(() => {
    try {
      const raw = window.sessionStorage.getItem(TAB_SESSION_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as {
          session?: EphemeralSession;
          matchFilter?: MatchFilter;
        };
        if (parsed.session?.tier === 'verified' || parsed.session?.tier === 'guest') {
          setSession(parsed.session);
        }
        if (parsed.matchFilter === 'verified_only' || parsed.matchFilter === 'everyone') {
          setMatchFilter(parsed.matchFilter);
        }
      }
    } catch {
      // Ignore storage error
    }
  }, []);

  useEffect(() => {
    if (!session) return;
    try {
      window.sessionStorage.setItem(
        TAB_SESSION_STORAGE_KEY,
        JSON.stringify({ session, matchFilter })
      );
    } catch {
      // Ignore storage error
    }
  }, [session, matchFilter]);

  useEffect(() => {
    const timer = setInterval(() => {
      setJokeIdx((prev) => (prev + 1) % CAMPUS_ONE_LINERS.length);
    }, 7000);
    return () => clearInterval(timer);
  }, []);

  const liveValidation = useMemo(() => {
    if (studentIdInput.length === 0) return null;
    return validateButexStudentId(studentIdInput);
  }, [studentIdInput]);

  const campusCheckResult = useMemo(() => {
    if (!selectedCampusOpt) return null;
    return (
      BN_COPY.entryModal.campusCheckOptions.find((o) => o.id === selectedCampusOpt) ?? null
    );
  }, [selectedCampusOpt]);

  function hasAcceptedRules(): boolean {
    if (typeof window === 'undefined') return true;
    try {
      return window.localStorage.getItem(RULES_ACCEPTED_KEY) === '1';
    } catch {
      return true;
    }
  }

  function proceedToSearch(
    tier: 'verified' | 'guest',
    filter: MatchFilter,
    mood: ChatMood = selectedMood,
    ticket?: string
  ) {
    const resolvedTicket = ticket ?? (tier === 'verified' ? session?.ticket : undefined);
    if (!hasAcceptedRules()) {
      setPendingStart({ tier, filter, mood, ticket: resolvedTicket });
      setRulesOpen(true);
      return;
    }
    void chat.startSearch(tier, filter, mood, resolvedTicket);
  }

  function handleConfirmRules() {
    try {
      window.localStorage.setItem(RULES_ACCEPTED_KEY, '1');
    } catch {
      // Ignore storage error
    }
    setRulesOpen(false);
    if (pendingStart) {
      const next = pendingStart;
      setPendingStart(null);
      void chat.startSearch(next.tier, next.filter, next.mood, next.ticket);
    }
  }

  function handleOpenEntry(tab: EntryTab) {
    setEntryTab(tab);
    setFormError(null);
    setEntryOpen(true);
  }

  function handlePrimaryButexClick() {
    if (session?.tier === 'verified') {
      proceedToSearch('verified', matchFilter, selectedMood, session.ticket);
      return;
    }
    handleOpenEntry('student');
  }

  function handlePrimaryGuestClick() {
    if (session) {
      const targetFilter: MatchFilter = 'everyone';
      setMatchFilter(targetFilter);
      proceedToSearch(session.tier, targetFilter, selectedMood, session.ticket);
      return;
    }
    setSession({ tier: 'guest', campusCheckPassed: false });
    setMatchFilter('everyone');
    proceedToSearch('guest', 'everyone', selectedMood);
  }

  function handleMoodClick(moodId: ChatMood) {
    setSelectedMood(moodId);
    if (session) {
      proceedToSearch(
        session.tier,
        session.tier === 'verified' ? matchFilter : 'everyone',
        moodId,
        session.ticket
      );
      return;
    }
    handleOpenEntry('student');
  }

  async function handleStudentVerifySubmit(e: React.FormEvent) {
    e.preventDefault();
    if (verifyingId) return;

    const res = validateButexStudentId(studentIdInput);
    if (!res.valid) {
      setFormError(res.error ?? 'সঠিক BUTEX স্টুডেন্ট আইডি লিখুন।');
      return;
    }

    setVerifyingId(true);
    let signedTicket: string | undefined = undefined;

    try {
      const apiRes = await fetch('/api/session/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          studentId: res.normalized,
          sessionId: chat.tabSessionId || 'ephemeral-session',
        }),
      });
      if (apiRes.ok) {
        const data = (await apiRes.json()) as { valid?: boolean; ticket?: string; error?: string };
        if (!data.valid) {
          setFormError(data.error ?? 'সঠিক ১১ সংখ্যার BUTEX স্টুডেন্ট আইডি লিখুন।');
          setVerifyingId(false);
          return;
        }
        signedTicket = data.ticket;
      }
    } catch {
      // Allow graceful fallback if offline/preview
    } finally {
      setVerifyingId(false);
    }

    // Immediately discard raw Student ID — never persisted anywhere
    setStudentIdInput('');
    setFormError(null);
    setEntryOpen(false);
    setSession({
      tier: 'verified',
      campusCheckPassed: Boolean(campusCheckResult?.isCorrect),
      ticket: signedTicket,
    });
    proceedToSearch('verified', matchFilter, selectedMood, signedTicket);
  }

  function handleModalGuestSubmit() {
    setStudentIdInput('');
    setFormError(null);
    setEntryOpen(false);
    setSession({ tier: 'guest', campusCheckPassed: false });
    setMatchFilter('everyone');
    proceedToSearch('guest', 'everyone', selectedMood);
  }

  // 1. Server-enforced Device Ban Screen
  if (chat.banState.isBanned) {
    return <BannedScreen banState={chat.banState} />;
  }

  // 2. Waiting Stage ("ক্যাম্পাসের কাউকে খোঁজা হচ্ছে...")
  if (chat.phase === 'searching') {
    const activeTier = session?.tier ?? 'guest';
    return (
      <SearchingOverlay
        userTier={activeTier}
        matchFilter={activeTier === 'verified' ? matchFilter : 'everyone'}
        activeMood={chat.activeMood}
        moodRelaxed={chat.moodRelaxed}
        onlineCount={chat.onlineCount}
        onRelaxMood={() => void chat.relaxMood()}
        onCancel={() => void chat.cancelSearch()}
      />
    );
  }

  // 3. Active / Disconnected Chat Room (Supports Seamless Refresh-Safe Restore!)
  if (chat.phase === 'connected' || chat.phase === 'disconnected') {
    return (
      <ChatScreen
        peerTier={chat.peer?.badge ?? 'guest'}
        peerSeed={chat.peer?.sessionId ?? 'peer-1'}
        matchedMood={chat.peer?.mood ?? chat.activeMood}
        reconnecting={chat.reconnecting}
        messages={chat.messages}
        peerTyping={chat.peerTyping}
        peerDisconnected={chat.phase === 'disconnected'}
        toast={chat.toast}
        soundEnabled={chat.soundEnabled}
        backgroundId={chat.chatBackgroundId}
        lastGameEvent={chat.lastGameEvent}
        isPreviewMode={!chat.isRealtimeEnabled}
        onToggleSound={chat.toggleSound}
        onSelectBackground={chat.changeChatBackground}
        onSendMessage={chat.sendMessage}
        onReactToMessage={chat.reactToMessage}
        onSendGameEvent={chat.sendGameEvent}
        onTypingChange={chat.notifyTyping}
        onShowToast={chat.showToast}
        onDismissToast={chat.dismissToast}
        onNextStranger={() => void chat.nextStranger()}
        onEndChat={() => void chat.endChat()}
        onBlockPeer={() => void chat.blockPeer()}
        onReportPeer={(reason) => void chat.reportPeer(reason)}
        onPreviewToggleTyping={chat.previewToggleTyping}
        onPreviewToggleDisconnect={chat.previewToggleDisconnected}
        onPreviewTogglePeerTier={chat.previewTogglePeerBadge}
      />
    );
  }

  // 4. Full-Viewport Editorial Landing Stage (Zero clutter over the BUTEX campus!)
  return (
    <div className="fixed inset-0 flex h-[100dvh] flex-col justify-between overflow-hidden">
      {/* Photo-Faithful Animated BUTEX Academic Building & Green Field */}
      <ButexCampusScene />

      {/* Clean Editorial Top Bar */}
      <TopBar />

      {/* Floating Hero Stack in Upper Open Sky (Leaves BUTEX Building Unobstructed!) */}
      <main className="chat-scroll relative z-10 mx-auto flex min-h-0 w-full max-w-[40rem] flex-1 flex-col items-center justify-start overflow-y-auto px-4 pt-3 pb-3 text-center sm:pt-7">
        {/* Poetic Bengali Headline */}
        <h1 className="sky-halo animate-rise text-balance text-[clamp(1.65rem,5.4vw,2.65rem)] font-semibold leading-[1.2] text-[var(--text)]">
          {BN_COPY.landing.heroTitle}
        </h1>

        {/* High-Contrast Live Online Counter Pill */}
        <div
          className="editorial-pill animate-rise mt-2.5 inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-[13px] font-semibold text-[var(--text)] sm:mt-3 sm:text-sm"
          style={{ '--delay': '40ms' } as React.CSSProperties}
          aria-live="polite"
        >
          <span className="relative flex h-2.5 w-2.5 shrink-0" aria-hidden="true">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500" />
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span>এখন</span>
            <span className="tabular-nums rounded-md bg-emerald-500/18 px-2 py-0.5 text-[15px] font-bold leading-none text-emerald-700 ring-1 ring-emerald-500/30 dark:bg-emerald-400/22 dark:text-emerald-200 dark:ring-emerald-300/35 sm:text-base">
              {toBengaliDigits(chat.onlineCount)}
            </span>
            <span>জন সুতোতলায়</span>
          </span>
        </div>

        {/* Primary 2-Button Side-by-Side Choices (Badamtola `.choices` pattern) */}
        <div
          className="animate-rise mt-3.5 grid w-full max-w-[22.5rem] grid-cols-2 gap-2.5 sm:mt-4"
          style={{ '--delay': '80ms' } as React.CSSProperties}
        >
          <button
            type="button"
            onClick={handlePrimaryButexClick}
            className="flex h-12 cursor-pointer items-center justify-center gap-1.5 rounded-[12px] bg-[var(--accent)] px-4 text-sm font-semibold text-white transition hover:bg-[var(--accent-press)] active:scale-[0.98] sm:text-[15px]"
            style={{ boxShadow: 'var(--lift)' }}
          >
            <GraduationCap className="h-4.5 w-4.5 shrink-0" />
            <span>{BN_COPY.landing.choiceButex}</span>
          </button>

          <button
            type="button"
            onClick={handlePrimaryGuestClick}
            className="editorial-pill flex h-12 cursor-pointer items-center justify-center gap-1.5 rounded-[12px] px-4 text-sm font-semibold text-[var(--text)] transition hover:brightness-95 active:scale-[0.98] sm:text-[15px]"
          >
            <UserRound className="h-4.5 w-4.5 shrink-0" />
            <span>{BN_COPY.landing.choiceGuest}</span>
          </button>
        </div>

        {/* 3 Bespoke Campus Hangout Mood Cards (Badamtola `.game-cards` pattern) */}
        <div
          className="animate-rise mt-4 w-full max-w-[26rem] sm:mt-5"
          style={{ '--delay': '140ms' } as React.CSSProperties}
        >
          <p className="editorial-pill mb-2 inline-block rounded-full px-3 py-0.5 text-xs font-medium text-[var(--second)] sm:text-[13px]">
            {BN_COPY.landing.moodHeading}
          </p>
          <div className="grid grid-cols-3 gap-2.5">
            {BN_COPY.landing.moods.map((mood) => {
              const moodKey = mood.id as ChatMood;
              const active = selectedMood === moodKey;
              return (
                <button
                  key={mood.id}
                  type="button"
                  onClick={() => handleMoodClick(moodKey)}
                  className={`editorial-card group relative flex cursor-pointer flex-col overflow-hidden rounded-[14px] text-center transition-transform duration-200 hover:-translate-y-[3px] active:scale-[0.98] ${
                    active ? 'ring-2 ring-[var(--accent)]' : ''
                  }`}
                >
                  <div className="aspect-[1.58/1] w-full overflow-hidden">
                    <MoodCardArt id={mood.id} />
                  </div>
                  <span className="px-1.5 py-2 text-xs font-semibold text-[var(--text)] sm:text-[13.5px]">
                    {mood.title}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Rotating Witty BUTEX Campus Joke Pill (`.note`) */}
        <div
          className="editorial-pill animate-rise mt-3.5 max-w-[26rem] rounded-[14px] px-4 py-2 text-center sm:mt-4"
          style={{ '--delay': '210ms' } as React.CSSProperties}
        >
          <p className="text-[12px] font-medium leading-snug text-[var(--text)]/90 sm:text-[13px]">
            {CAMPUS_ONE_LINERS[jokeIdx]}
          </p>
        </div>

        {/* Verified Badge Shortcut Pill (Badamtola `.get-badge` pattern) */}
        <div
          className="animate-rise mt-2.5"
          style={{ '--delay': '260ms' } as React.CSSProperties}
        >
          {session?.tier === 'verified' ? (
            <button
              type="button"
              onClick={() => handleOpenEntry('student')}
              className="editorial-pill inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold text-[var(--verified)] transition hover:scale-[1.02]"
            >
              <BadgeCheck className="h-4 w-4 shrink-0" />
              <span>
                {BN_COPY.header.verifiedBadge} •{' '}
                {matchFilter === 'verified_only'
                  ? BN_COPY.entryModal.filterVerifiedOnly
                  : BN_COPY.entryModal.filterEveryone}
              </span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => handleOpenEntry('student')}
              className="editorial-pill inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium text-[var(--text)] transition hover:scale-[1.02]"
            >
              <BadgeCheck className="h-4 w-4 shrink-0 text-[var(--verified)]" />
              <span>{BN_COPY.landing.getBadgePill}</span>
            </button>
          )}
        </div>
      </main>

      {/* Unobtrusive Road Footer Disclaimer */}
      <footer className="relative z-10 flex h-8 items-center justify-center px-4 text-center">
        <p className="text-[12.5px] font-medium text-white/90">
          {BN_COPY.landing.disclaimer}
        </p>
      </footer>

      {/* ================================================================= */}
      {/* ENTRY CHOICE MODAL ("কীভাবে ঢুকবে?" — Student ID + Guest)         */}
      {/* ================================================================= */}
      {entryOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={BN_COPY.entryModal.title}
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ backgroundColor: 'var(--backdrop)' }}
          onClick={() => setEntryOpen(false)}
        >
          <div
            className="editorial-card animate-bubble max-h-[90dvh] w-full max-w-[27.5rem] overflow-y-auto rounded-[20px] p-5 sm:p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-start justify-between gap-2">
              <div>
                <h2 className="text-xl font-semibold text-[var(--text)]">
                  {BN_COPY.entryModal.title}
                </h2>
                <p className="mt-0.5 text-xs text-[var(--second)]">
                  {BN_COPY.entryModal.subtitle}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEntryOpen(false)}
                aria-label={BN_COPY.entryModal.closeAria}
                className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[var(--raised)] text-[var(--second)] hover:text-[var(--text)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Active Mood Pill Inside Entry Modal */}
            {selectedMood !== 'any' && (
              <div className="mb-3 flex items-center justify-between rounded-[11px] bg-[var(--accent)]/12 px-3 py-2 text-xs">
                <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--accent)]">
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>নির্বাচিত মুড: {MOOD_LABELS_BN[selectedMood]}</span>
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedMood('any')}
                  className="cursor-pointer rounded-md px-1.5 py-0.5 text-[11px] font-medium text-[var(--second)] hover:bg-[var(--raised)] hover:text-[var(--text)]"
                >
                  সব মুড
                </button>
              </div>
            )}

            {/* Clean Segmented Tabs inside Modal */}
            <div className="mb-4 grid grid-cols-2 gap-1.5 rounded-[12px] bg-[var(--raised)] p-1">
              <button
                type="button"
                onClick={() => {
                  setEntryTab('student');
                  setFormError(null);
                }}
                className={`h-9 cursor-pointer rounded-[9px] text-xs font-semibold transition sm:text-sm ${
                  entryTab === 'student'
                    ? 'bg-[var(--bg)] text-[var(--text)] shadow-xs'
                    : 'text-[var(--second)] hover:text-[var(--text)]'
                }`}
              >
                {BN_COPY.entryModal.tabStudent}
              </button>
              <button
                type="button"
                onClick={() => {
                  setEntryTab('guest');
                  setFormError(null);
                }}
                className={`h-9 cursor-pointer rounded-[9px] text-xs font-semibold transition sm:text-sm ${
                  entryTab === 'guest'
                    ? 'bg-[var(--bg)] text-[var(--text)] shadow-xs'
                    : 'text-[var(--second)] hover:text-[var(--text)]'
                }`}
              >
                {BN_COPY.entryModal.tabGuest}
              </button>
            </div>

            {entryTab === 'student' ? (
              <form
                onSubmit={(e) => void handleStudentVerifySubmit(e)}
                noValidate
                className="space-y-3.5"
              >
                {/* 11-Digit BUTEX Student ID Field */}
                <div>
                  <div className="mb-1 flex items-center justify-between">
                    <label
                      htmlFor="sutotola-student-id"
                      className="text-xs font-semibold text-[var(--text)] sm:text-[13px]"
                    >
                      {BN_COPY.entryModal.studentIdLabel}
                    </label>
                    <span
                      className={`text-[11px] font-medium tabular-nums ${
                        liveValidation?.valid ? 'text-[var(--accent)]' : 'text-[var(--muted)]'
                      }`}
                    >
                      {BN_COPY.entryModal.studentIdLengthTemplate.replace(
                        '{current}',
                        toBengaliDigits(studentIdInput.length)
                      )}
                    </span>
                  </div>
                  <div className="relative">
                    <input
                      id="sutotola-student-id"
                      type="text"
                      inputMode="numeric"
                      autoComplete="off"
                      maxLength={12}
                      value={studentIdInput}
                      onChange={(e) => {
                        setStudentIdInput(sanitizeStudentIdInput(e.target.value));
                        if (formError) setFormError(null);
                      }}
                      placeholder={BN_COPY.entryModal.studentIdPlaceholder}
                      className="h-11 w-full rounded-[12px] border border-[var(--line-soft)] bg-[var(--raised)] px-3.5 pr-10 text-[16px] font-medium text-[var(--text)] outline-none transition placeholder:text-[var(--muted)] focus:border-[var(--accent)] focus:bg-[var(--bg)] sm:text-sm"
                    />
                    {liveValidation?.valid && (
                      <CheckCircle2 className="pointer-events-none absolute top-1/2 right-3 h-4.5 w-4.5 -translate-y-1/2 text-[var(--accent)]" />
                    )}
                  </div>
                  <div className="mt-1 min-h-[20px] text-[11.5px]">
                    {formError ? (
                      <p role="alert" className="font-medium text-[var(--danger)]">
                        {formError}
                      </p>
                    ) : liveValidation?.valid ? (
                      <p className="inline-flex items-center gap-1 font-medium text-[var(--accent)]">
                        <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                        <span>
                          {liveValidation.batchLabel} • {liveValidation.departmentLabel}
                        </span>
                      </p>
                    ) : (
                      <p className="text-[var(--muted)]">{BN_COPY.entryModal.studentIdHint}</p>
                    )}
                  </div>
                </div>

                {/* Optional 1-Click Quick Campus Check */}
                <div className="rounded-[12px] border border-[var(--line-soft)] bg-[var(--raised)] p-3">
                  <div className="mb-1 flex items-center justify-between text-[11px]">
                    <span className="font-semibold text-[var(--second)]">
                      {BN_COPY.entryModal.campusCheckLabel}
                    </span>
                    {campusCheckResult?.isCorrect && (
                      <span className="font-semibold text-[var(--accent)]">সঠিক ✓</span>
                    )}
                  </div>
                  <p className="mb-2 text-xs font-medium text-[var(--text)]">
                    {BN_COPY.entryModal.campusCheckQuestion}
                  </p>
                  <div className="grid grid-cols-3 gap-1.5">
                    {BN_COPY.entryModal.campusCheckOptions.map((opt) => {
                      const active = selectedCampusOpt === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() =>
                            setSelectedCampusOpt((p) => (p === opt.id ? null : opt.id))
                          }
                          className={`h-8 cursor-pointer rounded-[9px] border text-xs font-medium transition ${
                            active
                              ? opt.isCorrect
                                ? 'border-[var(--accent)] bg-[var(--accent)] text-white'
                                : 'border-[var(--danger)] bg-[var(--danger)] text-white'
                              : 'border-[var(--line-soft)] bg-[var(--bg)] text-[var(--text)] hover:bg-[var(--press)]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Match Filter Toggle for Verified Students */}
                <div>
                  <p className="mb-1.5 text-xs font-semibold text-[var(--text)]">
                    {BN_COPY.entryModal.filterLabel}
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setMatchFilter('verified_only')}
                      className={`h-10 cursor-pointer rounded-[11px] border px-2.5 text-xs font-semibold transition ${
                        matchFilter === 'verified_only'
                          ? 'border-[var(--accent)] bg-[var(--accent)]/12 text-[var(--accent)]'
                          : 'border-[var(--line-soft)] bg-[var(--raised)] text-[var(--second)]'
                      }`}
                    >
                      {BN_COPY.entryModal.filterVerifiedOnly}
                    </button>
                    <button
                      type="button"
                      onClick={() => setMatchFilter('everyone')}
                      className={`h-10 cursor-pointer rounded-[11px] border px-2.5 text-xs font-semibold transition ${
                        matchFilter === 'everyone'
                          ? 'border-[var(--accent)] bg-[var(--accent)]/12 text-[var(--accent)]'
                          : 'border-[var(--line-soft)] bg-[var(--raised)] text-[var(--second)]'
                      }`}
                    >
                      {BN_COPY.entryModal.filterEveryone}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={verifyingId}
                  className="flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-[12px] bg-[var(--accent)] px-4 text-sm font-semibold text-white transition hover:bg-[var(--accent-press)] active:scale-[0.98] disabled:opacity-65"
                >
                  <BadgeCheck className="h-4.5 w-4.5" />
                  <span>{verifyingId ? 'যাচাই হচ্ছে...' : BN_COPY.entryModal.studentSubmitCta}</span>
                </button>
              </form>
            ) : (
              <div className="space-y-4 py-2 text-center">
                <p className="text-sm leading-[1.65] text-[var(--second)]">
                  {BN_COPY.entryModal.guestBody}
                </p>
                <button
                  type="button"
                  onClick={handleModalGuestSubmit}
                  className="flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-[12px] bg-[var(--accent)] px-4 text-sm font-semibold text-white transition hover:bg-[var(--accent-press)] active:scale-[0.98]"
                >
                  <UserRound className="h-4.5 w-4.5" />
                  <span>{BN_COPY.entryModal.guestSubmitCta}</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* COMMUNITY RULES MODAL ("আড্ডায় বসার আগে" — First Entry Only)     */}
      {/* ================================================================= */}
      {rulesOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={BN_COPY.rulesModal.title}
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ backgroundColor: 'var(--backdrop)' }}
          onClick={() => setRulesOpen(false)}
        >
          <div
            className="editorial-card animate-bubble max-h-[86dvh] w-full max-w-[27rem] overflow-y-auto rounded-[20px] p-5 sm:p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-xl font-semibold text-[var(--text)]">
              {BN_COPY.rulesModal.title}
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[var(--second)]">
              {BN_COPY.rulesModal.subtitle}
            </p>

            <ul className="my-4 space-y-2.5 text-sm leading-[1.6] text-[var(--text)]">
              {BN_COPY.rulesModal.rules.map((rule, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-2.5 rounded-[12px] bg-[var(--raised)] px-3 py-2.5 text-[13px]"
                >
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--accent)]/15 text-[11px] font-bold text-[var(--accent)]">
                    {toBengaliDigits(idx + 1)}
                  </span>
                  <span>{rule}</span>
                </li>
              ))}
            </ul>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setRulesOpen(false);
                  setPendingStart(null);
                }}
                className="h-11 cursor-pointer rounded-[12px] bg-[var(--raised)] px-4 text-sm font-medium text-[var(--text)] transition hover:bg-[var(--press)]"
              >
                {BN_COPY.rulesModal.laterCta}
              </button>
              <button
                type="button"
                onClick={handleConfirmRules}
                className="h-11 cursor-pointer rounded-[12px] bg-[var(--accent)] px-4 text-sm font-semibold text-white transition hover:bg-[var(--accent-press)]"
              >
                {BN_COPY.rulesModal.agreeCta}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
