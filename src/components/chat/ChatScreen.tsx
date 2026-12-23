'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowUp,
  BadgeCheck,
  Bike,
  BookOpen,
  Check,
  CheckCheck,
  CheckCircle2,
  Coffee,
  Gamepad2,
  MoreVertical,
  RefreshCw,
  Reply,
  SkipForward,
  SlidersHorizontal,
  Sparkles,
  UserX,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { ButexCampusScene } from '@/components/campus/ButexCampusScene';
import { ChatBackgroundCanvas } from '@/components/chat/ChatBackgroundCanvas';
import { ThemeGrid } from '@/components/chat/ChatBackgroundPicker';
import { MiniGameDrawer } from '@/components/chat/MiniGameDrawer';
import { ReportModal } from '@/components/chat/ReportModal';
import { TopBar } from '@/components/landing/TopBar';
import { useTheme } from '@/components/providers/ThemeProvider';
import type {
  ChatToast,
  DispatchedGameEvent,
  EphemeralChatMessage,
  ReplySnapshot,
} from '@/hooks/useAnonymousChat';
import {
  getChatBackgroundPreset,
  type ChatBackgroundId,
} from '@/lib/chat/backgrounds';
import {
  BN_COPY,
  CAMPUS_PERSONAS,
  ICEBREAKERS_BY_MOOD,
  MOOD_LABELS_BN,
  QUICK_REACTIONS,
  toBengaliDigits,
} from '@/lib/i18n/bn';
import type { ChatMood, MiniGameId } from '@/lib/matchmaking';

export type PeerTier = 'verified' | 'guest';

interface ChatScreenProps {
  peerTier: PeerTier;
  peerSeed?: string;
  matchedMood?: ChatMood;
  reconnecting?: boolean;
  messages: EphemeralChatMessage[];
  peerTyping: boolean;
  peerDisconnected: boolean;
  toast: ChatToast | null;
  soundEnabled: boolean;
  backgroundId: ChatBackgroundId;
  lastGameEvent: DispatchedGameEvent | null;
  isPreviewMode: boolean;
  onToggleSound: () => void;
  onSelectBackground: (id: ChatBackgroundId) => void;
  onSendMessage: (text: string, replyTo?: ReplySnapshot) => Promise<boolean>;
  onReactToMessage: (messageId: string, emoji: string) => void;
  onSendGameEvent: (game: MiniGameId, action: string, payload?: Record<string, unknown>) => void;
  onTypingChange: (isTyping: boolean) => void;
  onShowToast: (message: string, tone?: 'warning' | 'success') => void;
  onDismissToast: () => void;
  onNextStranger: () => void;
  onEndChat: () => void;
  onBlockPeer: () => void;
  onReportPeer: (reasonId: string) => void;
  onPreviewToggleTyping?: () => void;
  onPreviewToggleDisconnect?: () => void;
  onPreviewTogglePeerTier?: () => void;
}

function hashSeed(str: string): number {
  let h = 0;
  for (let i = 0; i < str.length; i++) {
    h = (h * 31 + str.charCodeAt(i)) | 0;
  }
  return Math.abs(h);
}

const AVATAR_COLORS = ['#9bb8d3', '#b85a35', '#2e7d5b', '#7b68ae', '#c07a2c'];

function PersonaAvatar({
  seedIndex,
  size = 'md',
  away = false,
}: {
  seedIndex: number;
  size?: 'sm' | 'md' | 'lg';
  away?: boolean;
}) {
  const color = AVATAR_COLORS[seedIndex % AVATAR_COLORS.length];
  const Icon = [Bike, Coffee, BookOpen][seedIndex % 3];
  const dims =
    size === 'lg'
      ? 'h-16 w-16'
      : size === 'sm'
        ? 'h-9 w-9'
        : 'h-10 w-10';
  const iconDims =
    size === 'lg' ? 'h-7 w-7' : size === 'sm' ? 'h-4.5 w-4.5' : 'h-5 w-5';

  return (
    <div
      className={`flex shrink-0 items-center justify-center rounded-full text-white transition-opacity ${dims} ${
        away ? 'opacity-40' : 'opacity-100'
      }`}
      style={{ backgroundColor: color }}
      aria-hidden="true"
    >
      <Icon className={iconDims} />
    </div>
  );
}

export function ChatScreen({
  peerTier,
  peerSeed = 'peer-1',
  matchedMood = 'any',
  reconnecting = false,
  messages,
  peerTyping,
  peerDisconnected,
  toast,
  soundEnabled,
  backgroundId,
  lastGameEvent,
  isPreviewMode,
  onToggleSound,
  onSelectBackground,
  onSendMessage,
  onReactToMessage,
  onSendGameEvent,
  onTypingChange,
  onShowToast,
  onDismissToast,
  onNextStranger,
  onEndChat,
  onBlockPeer,
  onReportPeer,
  onPreviewToggleTyping,
  onPreviewToggleDisconnect,
  onPreviewTogglePeerTier,
}: ChatScreenProps) {
  const { light } = useTheme();
  const isNight = light === 'night';

  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [gamesOpen, setGamesOpen] = useState(false);
  const [hasUnreadGame, setHasUnreadGame] = useState(false);
  const [activeGameLabel, setActiveGameLabel] = useState<string | null>(null);
  const [gameEndSignal, setGameEndSignal] = useState(0);
  const [leaveArmed, setLeaveArmed] = useState(false);
  const [inputText, setInputText] = useState('');
  const [replyingTo, setReplyingTo] = useState<ReplySnapshot | null>(null);
  const [activeActionMsgId, setActiveActionMsgId] = useState<string | null>(null);
  const [icebreakerOffset, setIcebreakerOffset] = useState(0);
  const [showDemoControls, setShowDemoControls] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const leaveArmTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const typingStopTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastSeenGameSeqRef = useRef<number>(0);

  const peerSeedNum = useMemo(() => hashSeed(peerSeed), [peerSeed]);
  const peerPersona = CAMPUS_PERSONAS[peerSeedNum % CAMPUS_PERSONAS.length];
  const selfPersona = CAMPUS_PERSONAS[(peerSeedNum + 3) % CAMPUS_PERSONAS.length];

  const activePreset = getChatBackgroundPreset(backgroundId);
  const chatAccent = isNight ? activePreset.accentNight : activePreset.accentDay;

  // Reset per-conversation UI states whenever matched with a new stranger
  useEffect(() => {
    setReplyingTo(null);
    setActiveActionMsgId(null);
    setHasUnreadGame(false);
    setActiveGameLabel(null);
    setGamesOpen(false);
    setLeaveArmed(false);
    setInputText('');
  }, [peerSeed]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, peerTyping, peerDisconnected]);

  // Notify if peer interacts in a mini-game while the drawer is closed (ignore 'end')
  useEffect(() => {
    if (!lastGameEvent || lastGameEvent.seq === lastSeenGameSeqRef.current) return;
    lastSeenGameSeqRef.current = lastGameEvent.seq;
    if (lastGameEvent.packet.action === 'end') {
      setHasUnreadGame(false);
      setActiveGameLabel(null);
      setGamesOpen(false);
      return;
    }
    if (!gamesOpen) {
      setHasUnreadGame(true);
    }
  }, [gamesOpen, lastGameEvent]);

  useEffect(() => {
    return () => {
      if (leaveArmTimerRef.current) clearTimeout(leaveArmTimerRef.current);
      if (typingStopTimerRef.current) clearTimeout(typingStopTimerRef.current);
    };
  }, []);

  function handleSelectBackground(id: ChatBackgroundId) {
    onSelectBackground(id);
  }

  function handleLeaveTap() {
    if (leaveArmed || peerDisconnected) {
      if (leaveArmTimerRef.current) clearTimeout(leaveArmTimerRef.current);
      setLeaveArmed(false);
      onEndChat();
      return;
    }
    setLeaveArmed(true);
    if (leaveArmTimerRef.current) clearTimeout(leaveArmTimerRef.current);
    leaveArmTimerRef.current = setTimeout(() => setLeaveArmed(false), 3000);
  }

  function handleInputChange(e: React.ChangeEvent<HTMLTextAreaElement>) {
    const val = e.target.value;
    setInputText(val);

    if (val.trim().length > 0) {
      onTypingChange(true);
      if (typingStopTimerRef.current) clearTimeout(typingStopTimerRef.current);
      typingStopTimerRef.current = setTimeout(() => onTypingChange(false), 2200);
    } else {
      onTypingChange(false);
    }

    const el = textareaRef.current;
    if (el) {
      el.style.height = 'auto';
      el.style.height = `${Math.min(el.scrollHeight, 128)}px`;
      el.style.overflowY = el.scrollHeight > 128 ? 'auto' : 'hidden';
    }
  }

  function handlePaste(e: React.ClipboardEvent<HTMLTextAreaElement>) {
    if (e.clipboardData.files && e.clipboardData.files.length > 0) {
      e.preventDefault();
      onShowToast(BN_COPY.guards.mediaBlocked, 'warning');
    }
  }

  async function handleSubmit(e?: React.FormEvent) {
    if (e) e.preventDefault();
    if (peerDisconnected || inputText.trim().length === 0) return;

    const sent = await onSendMessage(inputText, replyingTo ?? undefined);
    if (sent) {
      setInputText('');
      setReplyingTo(null);
      setActiveActionMsgId(null);
      if (typingStopTimerRef.current) clearTimeout(typingStopTimerRef.current);
      onTypingChange(false);
      if (textareaRef.current) {
        textareaRef.current.style.height = 'auto';
        textareaRef.current.style.overflowY = 'hidden';
      }
    }
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void handleSubmit();
    } else if (e.key === 'Escape' && replyingTo) {
      setReplyingTo(null);
    }
  }

  function handleBlockPeer() {
    setMobileSheetOpen(false);
    onBlockPeer();
  }

  function handleStartReply(msg: EphemeralChatMessage) {
    setReplyingTo({ id: msg.id, sender: msg.sender, text: msg.text });
    setActiveActionMsgId(null);
    textareaRef.current?.focus();
  }

  // Find index of the latest self message to show clear Bengali "দেখেছে" / "পাঠানো হয়েছে" receipt underneath
  const lastSelfMessageIndex = useMemo(() => {
    for (let i = messages.length - 1; i >= 0; i--) {
      if (messages[i].sender === 'self') return i;
    }
    return -1;
  }, [messages]);

  const hasUserSentAny = useMemo(
    () => messages.some((m) => m.sender === 'self'),
    [messages]
  );

  const visibleIcebreakers = useMemo(() => {
    const pool = ICEBREAKERS_BY_MOOD[matchedMood] ?? ICEBREAKERS_BY_MOOD.any;
    const list: string[] = [];
    for (let i = 0; i < Math.min(3, pool.length); i++) {
      list.push(pool[(icebreakerOffset + i) % pool.length]);
    }
    return list;
  }, [icebreakerOffset, matchedMood]);

  /** Shared "Ke ke ache" + "Theme" content used in Desktop Sidebar AND Mobile Dialog */
  const sidebarContent = (
    <div className="flex flex-col gap-5">
      {/* Participants Section ("কে কে আছে") */}
      <div>
        <h2 className="mb-3 text-[15px] font-semibold text-[var(--text)]">
          {BN_COPY.chat.sidebarWhoTitle}
        </h2>
        <div className="space-y-3.5">
          {/* Partner Row */}
          <div className="space-y-2.5">
            <div className="flex items-center gap-3">
              <PersonaAvatar seedIndex={peerSeedNum} away={peerDisconnected} />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1">
                  <span className="truncate text-sm font-semibold text-[var(--text)]">
                    {peerPersona}
                  </span>
                  {peerTier === 'verified' && (
                    <BadgeCheck
                      className="h-4 w-4 shrink-0 text-[var(--verified)]"
                      aria-label={BN_COPY.header.verifiedBadge}
                    />
                  )}
                </div>
                <p
                  className={`text-xs ${
                    !peerDisconnected && peerTyping
                      ? 'font-medium text-[var(--accent)]'
                      : 'text-[var(--second)]'
                  }`}
                >
                  {peerDisconnected
                    ? BN_COPY.chat.statusAway
                    : peerTyping
                      ? BN_COPY.chat.statusTyping
                      : peerTier === 'verified'
                        ? BN_COPY.header.verifiedBadge
                        : BN_COPY.header.guestBadge}
                </p>
              </div>
            </div>

            {/* Clean Report / Block Pills */}
            <div className="flex items-center gap-2 pl-[52px]">
              <button
                type="button"
                onClick={() => {
                  setMobileSheetOpen(false);
                  setReportOpen(true);
                }}
                className="cursor-pointer rounded-[10px] bg-[var(--raised)] px-3 py-1.5 text-xs font-medium text-[var(--text)] transition hover:bg-[var(--press)]"
              >
                {BN_COPY.chat.reportButton}
              </button>
              <button
                type="button"
                onClick={handleBlockPeer}
                className="cursor-pointer rounded-[10px] bg-[var(--raised)] px-3 py-1.5 text-xs font-medium text-[var(--text)] transition hover:bg-[var(--press)]"
              >
                {BN_COPY.chat.blockButton}
              </button>
            </div>
          </div>

          {/* Self Row */}
          <div className="flex items-center gap-3">
            <PersonaAvatar seedIndex={peerSeedNum + 1} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-[var(--text)]">{selfPersona}</p>
              <p className="text-xs text-[var(--second)]">{BN_COPY.chat.youSubLabel}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Mini-Game Launch Button in Sidebar */}
      <button
        type="button"
        disabled={peerDisconnected}
        onClick={() => {
          setMobileSheetOpen(false);
          setHasUnreadGame(false);
          setGamesOpen(true);
        }}
        className="flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-[12px] border border-[var(--line-soft)] bg-[var(--raised)] text-xs font-semibold text-[var(--text)] transition hover:bg-[var(--press)] disabled:opacity-50"
      >
        <Gamepad2 className="h-4 w-4 text-[var(--accent)]" />
        <span>{BN_COPY.chat.gamesTitle}</span>
      </button>

      <div className="h-px bg-[var(--line-soft)]" />

      {/* 3×2 Illustrated Theme Picker ("থিম") */}
      <div>
        <h2 className="mb-3 text-[15px] font-semibold text-[var(--text)]">
          {BN_COPY.chat.sidebarThemeTitle}
        </h2>
        <ThemeGrid activeId={backgroundId} onSelect={handleSelectBackground} />
      </div>
    </div>
  );

  return (
    <div className="fixed inset-0 flex h-[100dvh] max-h-[100dvh] flex-col overflow-hidden">
      {/* Desktop Scenic BUTEX Campus Backdrop (hidden on mobile full-bleed chat) */}
      <div className="hidden md:block">
        <ButexCampusScene dimmed />
      </div>

      {/* Desktop Top Bar */}
      <TopBar className="hidden md:flex" />

      {/* Main Responsive Chat Stage: Full-Bleed on Mobile, Floating 2-Column Card on Desktop */}
      <div className="relative z-10 flex flex-1 min-h-0 items-center justify-center md:px-6 md:pt-3 md:pb-5">
        <div
          className="flex h-full w-full overflow-hidden bg-[var(--bg)] md:h-[min(47rem,100%)] md:w-[min(62rem,100%)] md:rounded-[20px] md:border md:border-[var(--line-soft)]"
          style={{ boxShadow: 'var(--lift-lg)' }}
        >
          {/* =============================================================== */}
          {/* DESKTOP LEFT SIDEBAR ("কে কে আছে" + 3×2 "থিম" Grid)             */}
          {/* =============================================================== */}
          <aside className="hidden w-[17.5rem] shrink-0 overflow-y-auto border-r border-[var(--line-soft)] bg-[var(--bg)] p-5 md:block">
            {sidebarContent}
          </aside>

          {/* =============================================================== */}
          {/* RIGHT CHAT PANE (Full Width on Mobile `100dvh`)                 */}
          {/* =============================================================== */}
          <section className="relative flex min-w-0 flex-1 flex-col overflow-hidden">
            {/* Editorial Bottom-Masked Chat Wallpaper */}
            <ChatBackgroundCanvas backgroundId={backgroundId} />

            {/* Chat Top Bar (`60px` mobile / `64px` desktop) */}
            <header className="relative z-20 flex h-[60px] shrink-0 items-center justify-between gap-2 border-b border-[var(--line-soft)] bg-[var(--bg)]/94 px-3 backdrop-blur-sm md:h-16 md:px-4">
              <div className="flex min-w-0 items-center gap-2">
                {/* 2-Tap Armed Leave Button (`←` -> `বের হবে?`) */}
                <button
                  type="button"
                  onClick={handleLeaveTap}
                  aria-label="আড্ডা ছেড়ে যান"
                  className={`inline-flex h-9 shrink-0 cursor-pointer items-center justify-center gap-1 rounded-[10px] px-2.5 text-xs font-semibold transition ${
                    leaveArmed
                      ? 'bg-[var(--text)] text-[var(--bg)]'
                      : 'text-[var(--text)] hover:bg-[var(--raised)]'
                  }`}
                >
                  <ArrowLeft className="h-4.5 w-4.5 shrink-0" />
                  {leaveArmed && <span className="whitespace-nowrap">{BN_COPY.chat.leaveArmLabel}</span>}
                </button>

                {/* Partner Avatar + Name + Verified Badge */}
                <button
                  type="button"
                  onClick={() => setMobileSheetOpen(true)}
                  className="flex min-w-0 cursor-pointer items-center gap-2.5 rounded-xl py-1 pr-2 text-left transition hover:bg-[var(--raised)]/60 md:pointer-events-none"
                >
                  <PersonaAvatar seedIndex={peerSeedNum} size="sm" away={peerDisconnected} />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1">
                      <span className="truncate text-sm font-semibold leading-tight text-[var(--text)]">
                        {peerPersona}
                      </span>
                      {peerTier === 'verified' && (
                        <BadgeCheck
                          className="h-4 w-4 shrink-0 text-[var(--verified)]"
                          aria-label={BN_COPY.header.verifiedBadge}
                        />
                      )}
                    </div>
                    <p
                      className={`truncate text-[11.5px] leading-tight ${
                        !peerDisconnected && peerTyping
                          ? 'font-semibold text-[var(--accent)]'
                          : 'text-[var(--second)]'
                      }`}
                    >
                      {peerDisconnected
                        ? BN_COPY.chat.statusAway
                        : peerTyping
                          ? BN_COPY.chat.statusTyping
                          : peerTier === 'verified'
                            ? BN_COPY.header.verifiedBadge
                            : BN_COPY.header.guestBadge}
                    </p>
                  </div>
                </button>
              </div>

              {/* Right Chat Actions: Sound + Mini Games + Mobile Menu + Next */}
              <div className="flex shrink-0 items-center gap-1">
                {isPreviewMode && (
                  <button
                    type="button"
                    onClick={() => setShowDemoControls((v) => !v)}
                    title={BN_COPY.chat.demoBarToggle}
                    className="inline-flex h-9 cursor-pointer items-center gap-1 rounded-[10px] bg-[var(--raised)] px-2 text-[11px] font-medium text-[var(--second)] transition hover:text-[var(--text)]"
                  >
                    <SlidersHorizontal className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">{BN_COPY.chat.demoBarToggle}</span>
                  </button>
                )}

                {/* Sound Mute / Unmute Toggle */}
                <button
                  type="button"
                  onClick={onToggleSound}
                  aria-label={soundEnabled ? BN_COPY.chat.soundOnAria : BN_COPY.chat.soundOffAria}
                  title={soundEnabled ? BN_COPY.chat.soundOnAria : BN_COPY.chat.soundOffAria}
                  className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-[10px] text-[var(--second)] transition hover:bg-[var(--raised)] hover:text-[var(--text)]"
                >
                  {soundEnabled ? (
                    <Volume2 className="h-4 w-4" />
                  ) : (
                    <VolumeX className="h-4 w-4 opacity-60" />
                  )}
                </button>

                {/* Mini Games Trigger */}
                <button
                  type="button"
                  disabled={peerDisconnected}
                  onClick={() => {
                    setHasUnreadGame(false);
                    setGamesOpen(true);
                  }}
                  aria-label={BN_COPY.chat.gamesTitle}
                  title={BN_COPY.chat.gamesTitle}
                  className="relative flex h-9 w-9 cursor-pointer items-center justify-center rounded-[10px] text-[var(--text)] transition hover:bg-[var(--raised)] disabled:opacity-40"
                >
                  <Gamepad2 className="h-4.5 w-4.5 text-[var(--accent)]" />
                  {hasUnreadGame ? (
                    <span className="absolute top-1.5 right-1.5 flex h-2.5 w-2.5">
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber-400 opacity-75" />
                      <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-amber-500" />
                    </span>
                  ) : activeGameLabel ? (
                    <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-emerald-500" />
                  ) : null}
                </button>

                {/* Mobile Theme / Report / Block Trigger (⋮) */}
                <button
                  type="button"
                  onClick={() => setMobileSheetOpen(true)}
                  aria-label={BN_COPY.chat.menuAria}
                  className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-[10px] text-[var(--text)] transition hover:bg-[var(--raised)] md:hidden"
                >
                  <MoreVertical className="h-4.5 w-4.5" />
                </button>

                {/* Next Stranger Pill ("পরের জন") */}
                <button
                  type="button"
                  onClick={onNextStranger}
                  className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-[10px] bg-[var(--raised)] px-2.5 text-xs font-semibold text-[var(--text)] transition hover:bg-[var(--press)] active:scale-[0.97] sm:px-3.5 sm:text-[13px]"
                >
                  <SkipForward className="hidden h-3.5 w-3.5 sm:inline" />
                  <span>{BN_COPY.chat.nextButton}</span>
                </button>
              </div>
            </header>

            {/* Reconnecting Status Strip after accidental reload */}
            {reconnecting && (
              <div className="relative z-20 flex items-center justify-center gap-2 border-b border-[var(--line-soft)] bg-amber-500/12 px-3 py-1.5 text-xs font-medium text-amber-700 dark:text-amber-200">
                <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                <span>{BN_COPY.chat.reconnectingBanner}</span>
              </div>
            )}

            {/* Discreet Preview Controls Strip */}
            {isPreviewMode && showDemoControls && (
              <div className="relative z-20 flex flex-wrap items-center justify-end gap-1.5 border-b border-[var(--line-soft)] bg-[var(--bg)]/90 px-3 py-1.5 text-[11px]">
                <button
                  type="button"
                  onClick={onPreviewToggleTyping}
                  className="cursor-pointer rounded-lg bg-[var(--raised)] px-2.5 py-1 font-medium text-[var(--text)] hover:bg-[var(--press)]"
                >
                  {BN_COPY.chat.demoTriggerTyping}
                </button>
                <button
                  type="button"
                  onClick={() => onShowToast(BN_COPY.guards.phoneBlocked, 'warning')}
                  className="cursor-pointer rounded-lg bg-[var(--raised)] px-2.5 py-1 font-medium text-[var(--text)] hover:bg-[var(--press)]"
                >
                  {BN_COPY.chat.demoTriggerWarning}
                </button>
                <button
                  type="button"
                  onClick={onPreviewToggleDisconnect}
                  className="cursor-pointer rounded-lg bg-[var(--raised)] px-2.5 py-1 font-medium text-[var(--text)] hover:bg-[var(--press)]"
                >
                  {BN_COPY.chat.demoTriggerDisconnect}
                </button>
                <button
                  type="button"
                  onClick={onPreviewTogglePeerTier}
                  className="cursor-pointer rounded-lg bg-[var(--raised)] px-2.5 py-1 font-medium text-[var(--text)] hover:bg-[var(--press)]"
                >
                  {BN_COPY.chat.demoTogglePeerTier}
                </button>
              </div>
            )}

            {/* Scrollable Message Feed */}
            <main
              className="chat-scroll relative z-10 flex-1 min-h-0 overflow-y-auto overscroll-contain px-3.5 py-4 sm:px-5"
              onClick={() => {
                if (activeActionMsgId) setActiveActionMsgId(null);
              }}
            >
              <div className="mx-auto flex max-w-2xl flex-col gap-2.5 pb-2">
                {/* Centered Intro Header */}
                <div className="my-3 flex flex-col items-center text-center">
                  <PersonaAvatar seedIndex={peerSeedNum} size="lg" away={peerDisconnected} />
                  <div className="mt-2.5 flex items-center gap-1">
                    <span className="text-base font-semibold text-[var(--text)]">
                      {peerPersona}
                    </span>
                    {peerTier === 'verified' && (
                      <BadgeCheck className="h-4.5 w-4.5 text-[var(--verified)]" />
                    )}
                  </div>
                  <p className="mt-0.5 text-xs text-[var(--second)]">
                    তুমি <span className="font-medium text-[var(--text)]">{selfPersona}</span>
                  </p>
                  {matchedMood !== 'any' && (
                    <span className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-[var(--raised)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--accent)]">
                      <Sparkles className="h-3 w-3" />
                      <span>{MOOD_LABELS_BN[matchedMood]} মুডে আড্ডা</span>
                    </span>
                  )}
                  <p className="mt-1.5 text-[11.5px] text-[var(--muted)]">
                    {BN_COPY.chat.introFootnote}
                  </p>
                </div>

                {/* 1-Click Campus Icebreakers (shown until user sends their first message) */}
                {!hasUserSentAny && !peerDisconnected && messages.length <= 1 && (
                  <div className="animate-bubble mx-auto my-1 w-full max-w-md rounded-[18px] border border-[var(--line-soft)] bg-[var(--bg)]/92 p-3.5 shadow-xs backdrop-blur-xs">
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text)]">
                        <Sparkles className="h-3.5 w-3.5 text-[var(--accent)]" />
                        <span>{BN_COPY.chat.icebreakerTitle}</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => setIcebreakerOffset((prev) => prev + 1)}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-[var(--raised)] px-2 py-1 text-[11px] font-medium text-[var(--second)] transition hover:text-[var(--text)]"
                      >
                        <RefreshCw className="h-3 w-3" />
                        <span>{BN_COPY.chat.icebreakerShuffle}</span>
                      </button>
                    </div>
                    <div className="flex flex-col gap-1.5">
                      {visibleIcebreakers.map((prompt) => (
                        <button
                          key={prompt}
                          type="button"
                          onClick={() => void onSendMessage(prompt)}
                          className="cursor-pointer rounded-[12px] border border-[var(--line-soft)] bg-[var(--raised)]/80 px-3 py-2 text-left text-xs font-medium leading-snug text-[var(--text)] transition hover:border-[var(--accent)]/50 hover:bg-[var(--press)] active:scale-[0.99]"
                        >
                          {prompt}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Message Bubbles */}
                {messages.map((msg, idx) => {
                  const isSelf = msg.sender === 'self';
                  const isSeen = msg.status === 'seen';
                  const isLastSelf = isSelf && idx === lastSelfMessageIndex;
                  const showActions = activeActionMsgId === msg.id;

                  // Build combined reaction chips
                  const reactionCounts = new Map<string, number>();
                  if (msg.reactions?.self) {
                    reactionCounts.set(
                      msg.reactions.self,
                      (reactionCounts.get(msg.reactions.self) ?? 0) + 1
                    );
                  }
                  if (msg.reactions?.peer) {
                    reactionCounts.set(
                      msg.reactions.peer,
                      (reactionCounts.get(msg.reactions.peer) ?? 0) + 1
                    );
                  }
                  const reactionEntries = Array.from(reactionCounts.entries());

                  return (
                    <div
                      key={msg.id}
                      className={`group animate-bubble flex flex-col ${
                        isSelf ? 'items-end' : 'items-start'
                      }`}
                    >
                      {/* Quick Reply + Reaction Action Bar */}
                      {!peerDisconnected && (
                        <div
                          onClick={(e) => e.stopPropagation()}
                          className={`mb-1 flex items-center gap-1 rounded-full border border-[var(--line-soft)] bg-[var(--bg)] px-2 py-0.5 shadow-sm transition-opacity ${
                            showActions
                              ? 'opacity-100'
                              : 'pointer-events-none h-0 overflow-hidden border-0 py-0 opacity-0 group-hover:pointer-events-auto group-hover:h-auto group-hover:border group-hover:py-0.5 group-hover:opacity-100'
                          }`}
                        >
                          {QUICK_REACTIONS.map((emoji) => {
                            const selected = msg.reactions?.self === emoji;
                            return (
                              <button
                                key={emoji}
                                type="button"
                                onClick={() => {
                                  onReactToMessage(msg.id, emoji);
                                  setActiveActionMsgId(null);
                                }}
                                className={`flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-base transition hover:scale-120 active:scale-95 sm:h-6 sm:w-6 sm:text-sm ${
                                  selected ? 'bg-[var(--accent)]/20' : ''
                                }`}
                              >
                                {emoji}
                              </button>
                            );
                          })}
                          <span className="mx-0.5 h-4 w-px bg-[var(--line-soft)] sm:h-3.5" />
                          <button
                            type="button"
                            onClick={() => handleStartReply(msg)}
                            aria-label={BN_COPY.chat.replyAria}
                            title={BN_COPY.chat.replyAria}
                            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-[var(--second)] transition hover:bg-[var(--raised)] hover:text-[var(--text)] active:scale-95 sm:h-6 sm:w-6"
                          >
                            <Reply className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
                          </button>
                        </div>
                      )}

                      {/* Bubble */}
                      <div
                        onClick={(e) => {
                          e.stopPropagation();
                          if (!peerDisconnected) {
                            setActiveActionMsgId((prev) => (prev === msg.id ? null : msg.id));
                          }
                        }}
                        className={`max-w-[82%] cursor-pointer px-3.5 py-2.5 text-[15px] leading-[1.6] sm:max-w-[74%] ${
                          isSelf
                            ? 'rounded-[20px] rounded-br-[6px] text-white shadow-xs'
                            : 'rounded-[20px] rounded-bl-[6px] border border-[var(--line-soft)] bg-[var(--bg)] text-[var(--text)] shadow-xs'
                        }`}
                        style={isSelf ? { backgroundColor: chatAccent } : undefined}
                      >
                        {/* Quoted Reply Preview Inside Bubble */}
                        {msg.replyTo && (
                          <div
                            className={`mb-2 rounded-[10px] border-l-2 px-2.5 py-1.5 text-xs leading-snug ${
                              isSelf
                                ? 'border-white/70 bg-black/15 text-white/90'
                                : 'border-[var(--accent)] bg-[var(--raised)] text-[var(--second)]'
                            }`}
                          >
                            <p className="text-[10.5px] font-semibold opacity-85">
                              {msg.replyTo.sender === 'self' ? 'তুমি' : peerPersona}
                            </p>
                            <p className="line-clamp-2 [overflow-wrap:anywhere]">{msg.replyTo.text}</p>
                          </div>
                        )}

                        <p className="[overflow-wrap:anywhere] whitespace-pre-wrap">{msg.text}</p>
                        <span
                          className={`mt-1 flex items-center justify-end gap-1 text-[10px] tabular-nums ${
                            isSelf ? 'text-white/80' : 'text-[var(--muted)]'
                          }`}
                        >
                          <span>{msg.timeBn}</span>
                          {isSelf &&
                            (isSeen ? (
                              <CheckCheck
                                className="h-3.5 w-3.5 text-sky-200"
                                aria-label={BN_COPY.chat.msgSeen}
                              />
                            ) : (
                              <Check
                                className="h-3.5 w-3.5 text-white/70"
                                aria-label={BN_COPY.chat.msgSent}
                              />
                            ))}
                        </span>
                      </div>

                      {/* Reaction Chips */}
                      {reactionEntries.length > 0 && (
                        <div
                          className={`-mt-1.5 flex items-center gap-1 px-2 ${
                            isSelf ? 'justify-end' : 'justify-start'
                          }`}
                        >
                          {reactionEntries.map(([emoji, count]) => (
                            <button
                              key={emoji}
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                if (!peerDisconnected) onReactToMessage(msg.id, emoji);
                              }}
                              className="inline-flex cursor-pointer items-center gap-0.5 rounded-full border border-[var(--line-soft)] bg-[var(--bg)] px-1.5 py-0.5 text-xs shadow-xs transition hover:scale-105"
                            >
                              <span>{emoji}</span>
                              {count > 1 && (
                                <span className="text-[10px] font-semibold text-[var(--second)] tabular-nums">
                                  {toBengaliDigits(count)}
                                </span>
                              )}
                            </button>
                          ))}
                        </div>
                      )}

                      {/* Explicit Bengali Seen / Sent Receipt on Latest Self Message */}
                      {isLastSelf && (
                        <span
                          className={`mt-1 mr-1 inline-flex items-center gap-1 text-[11px] font-medium ${
                            isSeen ? 'text-[var(--verified)]' : 'text-[var(--muted)]'
                          }`}
                        >
                          {isSeen ? (
                            <>
                              <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>
                                {BN_COPY.chat.msgSeen}
                                {msg.seenTimeBn ? ` • ${msg.seenTimeBn}` : ''}
                              </span>
                            </>
                          ) : (
                            <>
                              <Check className="h-3 w-3" aria-hidden="true" />
                              <span>{BN_COPY.chat.msgSent}</span>
                            </>
                          )}
                        </span>
                      )}
                    </div>
                  );
                })}

                {/* Typing Indicator Bubble ("লিখছে...") */}
                {peerTyping && !peerDisconnected && (
                  <div className="animate-bubble flex items-start">
                    <div className="inline-flex items-center gap-2 rounded-[20px] rounded-bl-[6px] border border-[var(--line-soft)] bg-[var(--bg)] px-3.5 py-2.5 shadow-xs">
                      <span className="text-xs font-medium text-[var(--second)]">
                        {BN_COPY.chat.typingIndicator}
                      </span>
                      <span className="inline-flex items-center gap-1" aria-hidden="true">
                        <span
                          className="animate-typing-dot h-1.5 w-1.5 rounded-full bg-[var(--accent)]"
                          style={{ '--dot-delay': '0s' } as React.CSSProperties}
                        />
                        <span
                          className="animate-typing-dot h-1.5 w-1.5 rounded-full bg-[var(--accent)]"
                          style={{ '--dot-delay': '0.18s' } as React.CSSProperties}
                        />
                        <span
                          className="animate-typing-dot h-1.5 w-1.5 rounded-full bg-[var(--accent)]"
                          style={{ '--dot-delay': '0.36s' } as React.CSSProperties}
                        />
                      </span>
                    </div>
                  </div>
                )}

                {/* Peer Disconnected Notice */}
                {peerDisconnected && (
                  <div className="animate-bubble my-4 flex justify-center">
                    <div className="editorial-card flex w-full max-w-sm flex-col items-center rounded-[20px] p-5 text-center">
                      <div className="mb-2.5 flex h-10 w-10 items-center justify-center rounded-full bg-[var(--raised)] text-[var(--danger)]">
                        <UserX className="h-5 w-5" />
                      </div>
                      <p className="text-sm font-semibold text-[var(--text)]">
                        {BN_COPY.chat.disconnectedNotice}
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-[var(--second)]">
                        {BN_COPY.chat.disconnectedSub}
                      </p>
                      <div className="mt-4 grid w-full grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={onNextStranger}
                          className="h-10 cursor-pointer rounded-[12px] bg-[var(--accent)] px-3 text-xs font-semibold text-white transition hover:bg-[var(--accent-press)]"
                        >
                          {BN_COPY.chat.nextButton}
                        </button>
                        <button
                          type="button"
                          onClick={onEndChat}
                          className="h-10 cursor-pointer rounded-[12px] bg-[var(--raised)] px-3 text-xs font-semibold text-[var(--text)] transition hover:bg-[var(--press)]"
                        >
                          {BN_COPY.chat.backHomeButton}
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                <div ref={messagesEndRef} />
              </div>
            </main>

            {/* Bottom Floating Pill Composer + Reply Bar + Game Invite + Toast */}
            <footer className="relative z-20 shrink-0 px-3 pt-1.5 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-4 sm:pb-4">
              <div className="mx-auto max-w-2xl space-y-2">
                {/* Minimized / Peer Active Mini-Game Bar (Resume anytime OR End Game completely) */}
                {(hasUnreadGame || activeGameLabel) && !gamesOpen && !peerDisconnected && (
                  <div className="animate-bubble flex items-center justify-between gap-2 rounded-[14px] border border-[var(--accent)]/35 bg-[var(--bg)]/95 px-3.5 py-2 text-xs shadow-md backdrop-blur-xs">
                    <div className="flex min-w-0 items-center gap-2 font-medium text-[var(--text)]">
                      <Gamepad2 className="h-4 w-4 shrink-0 text-[var(--accent)]" />
                      <span className="truncate">
                        {hasUnreadGame
                          ? `${peerPersona} মিনি গেমে চাল দিয়েছে!`
                          : `${activeGameLabel} চলছে — আবার ফিরবে?`}
                      </span>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setHasUnreadGame(false);
                          setGamesOpen(true);
                        }}
                        className="h-8 cursor-pointer rounded-lg bg-[var(--accent)] px-3 text-xs font-semibold text-white transition hover:bg-[var(--accent-press)] active:scale-[0.96]"
                      >
                        {hasUnreadGame ? 'খেলো' : 'ফিরো'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setHasUnreadGame(false);
                          setActiveGameLabel(null);
                          setGameEndSignal((n) => n + 1);
                        }}
                        title="খেলা শেষ করুন"
                        aria-label="খেলা শেষ করুন"
                        className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg bg-rose-500/14 text-[var(--danger)] transition hover:bg-rose-500/24 active:scale-[0.95]"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                )}

                {toast && (
                  <div
                    role="alert"
                    className={`animate-bubble flex items-start justify-between gap-2 rounded-[14px] border px-3.5 py-2.5 text-xs font-medium leading-relaxed shadow-md ${
                      toast.tone === 'warning'
                        ? 'border-amber-500/35 bg-amber-50 text-amber-950 dark:bg-amber-950/90 dark:text-amber-100'
                        : 'border-emerald-500/35 bg-emerald-50 text-emerald-950 dark:bg-emerald-950/90 dark:text-emerald-100'
                    }`}
                  >
                    <div className="flex items-start gap-2">
                      {toast.tone === 'warning' ? (
                        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-300" />
                      ) : (
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-300" />
                      )}
                      <span>{toast.message}</span>
                    </div>
                    <button
                      type="button"
                      onClick={onDismissToast}
                      aria-label="বন্ধ করুন"
                      className="shrink-0 cursor-pointer p-0.5 opacity-70 hover:opacity-100"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}

                {/* Active Reply Preview Bar */}
                {replyingTo && !peerDisconnected && (
                  <div className="animate-bubble flex items-center justify-between gap-2 rounded-[14px] border border-[var(--line-soft)] bg-[var(--bg)]/95 px-3.5 py-2 text-xs shadow-xs">
                    <div className="min-w-0 flex-1 border-l-2 border-[var(--accent)] pl-2.5">
                      <p className="font-semibold text-[var(--accent)]">
                        {replyingTo.sender === 'self'
                          ? BN_COPY.chat.replyingToSelf
                          : BN_COPY.chat.replyingToPeer}
                      </p>
                      <p className="truncate text-[var(--second)]">{replyingTo.text}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setReplyingTo(null)}
                      aria-label="উত্তর বাতিল করুন"
                      className="flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[var(--raised)] text-[var(--second)] hover:text-[var(--text)]"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}

                {/* Floating Pill Composer (Strictly Text-Only) */}
                <form
                  onSubmit={(e) => void handleSubmit(e)}
                  className="flex items-end gap-2 rounded-[26px] border border-[var(--line-soft)] bg-[var(--raised)] py-1.5 pr-1.5 pl-4 shadow-xs"
                >
                  <div className="relative flex-1">
                    <textarea
                      ref={textareaRef}
                      rows={1}
                      disabled={peerDisconnected}
                      value={inputText}
                      onChange={handleInputChange}
                      onKeyDown={handleKeyDown}
                      onBlur={() => {
                        if (typingStopTimerRef.current) clearTimeout(typingStopTimerRef.current);
                        onTypingChange(false);
                      }}
                      onPaste={handlePaste}
                      placeholder={
                        peerDisconnected
                          ? BN_COPY.chat.disconnectedNotice
                          : BN_COPY.chat.inputPlaceholder
                      }
                      className="chat-scroll block max-h-32 min-h-[36px] w-full resize-none overflow-y-hidden bg-transparent py-1.5 pr-2 text-[16px] leading-[1.45] text-[var(--text)] outline-none placeholder:text-[var(--muted)] disabled:cursor-not-allowed disabled:opacity-55 sm:text-[15px]"
                    />
                  </div>

                  {/* Circular ArrowUp Send Button (↑) */}
                  <button
                    type="submit"
                    aria-label={BN_COPY.chat.sendAria}
                    disabled={peerDisconnected || inputText.trim().length === 0}
                    className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full text-white transition hover:brightness-110 active:scale-[0.95] disabled:cursor-not-allowed disabled:opacity-35"
                    style={{ backgroundColor: chatAccent }}
                  >
                    <ArrowUp className="h-5 w-5" />
                  </button>
                </form>
              </div>
            </footer>
          </section>
        </div>
      </div>

      {/* MOBILE INFO + 3×2 THEME MODAL */}
      {mobileSheetOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={BN_COPY.chat.menuAria}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 md:hidden"
          style={{ backgroundColor: 'var(--backdrop)' }}
          onClick={() => setMobileSheetOpen(false)}
        >
          <div
            className="editorial-card animate-bubble relative max-h-[85dvh] w-full max-w-[23.5rem] overflow-y-auto rounded-[20px] p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setMobileSheetOpen(false)}
              aria-label={BN_COPY.entryModal.closeAria}
              className="absolute top-4 right-4 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-[var(--raised)] text-[var(--second)] hover:text-[var(--text)]"
            >
              <X className="h-4 w-4" />
            </button>
            {sidebarContent}
          </div>
        </div>
      )}

      {/* Live Mini Games Drawer (Keyed by peerSeed so switching strangers always resets games!) */}
      <MiniGameDrawer
        key={peerSeed}
        open={gamesOpen}
        peerName={peerPersona}
        peerDisconnected={peerDisconnected}
        lastGameEvent={lastGameEvent}
        endSignal={gameEndSignal}
        onSendGameEvent={onSendGameEvent}
        onSendChatPrompt={(text) => {
          void onSendMessage(text);
        }}
        onActiveGameChange={setActiveGameLabel}
        onMinimize={() => setGamesOpen(false)}
        onEndGame={() => {
          setGamesOpen(false);
          setHasUnreadGame(false);
          setActiveGameLabel(null);
        }}
      />

      {/* Report Confirmation Modal */}
      <ReportModal
        open={reportOpen}
        peerName={peerPersona}
        onConfirm={(reason) => {
          setReportOpen(false);
          onReportPeer(reason);
        }}
        onClose={() => setReportOpen(false)}
      />
    </div>
  );
}
