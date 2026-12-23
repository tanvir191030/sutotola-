'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Dices, Grid3X3, Minus, RotateCcw, Send, Sparkles, X } from 'lucide-react';
import type { DispatchedGameEvent } from '@/hooks/useAnonymousChat';
import type { MiniGameId } from '@/lib/matchmaking';
import {
  BN_COPY,
  THIS_OR_THAT_QUESTIONS,
  TRUTH_DARE_DECK,
  toBengaliDigits,
  type TruthDareCard,
} from '@/lib/i18n/bn';
import { inspectMessage } from '@/lib/securityFilter';

type CellValue = 'X' | 'O' | null;

const WIN_LINES: readonly [number, number, number][] = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];

function checkWinner(board: CellValue[]): { winner: 'X' | 'O' | 'draw' | null; line: number[] } {
  for (const [a, b, c] of WIN_LINES) {
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return { winner: board[a], line: [a, b, c] };
    }
  }
  if (board.every((cell) => cell !== null)) {
    return { winner: 'draw', line: [] };
  }
  return { winner: null, line: [] };
}

const GAME_LABELS_BN: Record<MiniGameId, string> = {
  ttt: 'কাটাকুটি',
  this_or_that: 'পছন্দ কুইজ',
  truth_dare: 'সত্য/সাহস',
};

interface MiniGameDrawerProps {
  open: boolean;
  peerName: string;
  peerDisconnected: boolean;
  lastGameEvent: DispatchedGameEvent | null;
  endSignal?: number;
  onSendGameEvent: (game: MiniGameId, action: string, payload?: Record<string, unknown>) => void;
  onSendChatPrompt: (text: string) => void;
  onActiveGameChange?: (label: string | null) => void;
  onMinimize: () => void;
  onEndGame: () => void;
}

export function MiniGameDrawer({
  open,
  peerName,
  peerDisconnected,
  lastGameEvent,
  endSignal = 0,
  onSendGameEvent,
  onSendChatPrompt,
  onActiveGameChange,
  onMinimize,
  onEndGame,
}: MiniGameDrawerProps) {
  const [activeTab, setActiveTab] = useState<MiniGameId>('ttt');
  const [gameSessionActive, setGameSessionActive] = useState(false);

  // --- Game 1: Tic-Tac-Toe (কাটাকুটি) ---
  const [board, setBoard] = useState<CellValue[]>(Array(9).fill(null));
  const [mySymbol, setMySymbol] = useState<'X' | 'O' | null>(null);
  const [turn, setTurn] = useState<'X' | 'O'>('X');
  const [tttScores, setTttScores] = useState({ self: 0, peer: 0 });
  const roundScoredRef = useRef(false);

  // --- Game 2: This or That (এইটা না ওইটা?) ---
  const [totIdx, setTotIdx] = useState(0);
  const [totSelfPick, setTotSelfPick] = useState<'a' | 'b' | null>(null);
  const [totPeerPick, setTotPeerPick] = useState<'a' | 'b' | null>(null);
  const [totStats, setTotStats] = useState({ matches: 0, total: 0 });
  const totScoredIdxRef = useRef<number>(-1);

  // --- Game 3: Truth or Dare (সত্য না সাহস) ---
  const [tdCard, setTdCard] = useState<{
    card: TruthDareCard;
    drawnBy: 'self' | 'peer';
    isCustom?: boolean;
  } | null>(null);
  const [customTdKind, setCustomTdKind] = useState<'truth' | 'dare'>('truth');
  const [customTdText, setCustomTdText] = useState('');
  const [customTdError, setCustomTdError] = useState<string | null>(null);

  const lastHandledSeqRef = useRef<number>(0);
  const lastEndSignalRef = useRef<number>(endSignal);

  const tttResult = checkWinner(board);

  function resetAllGameStates() {
    roundScoredRef.current = false;
    setBoard(Array(9).fill(null));
    setMySymbol(null);
    setTurn('X');
    setTttScores({ self: 0, peer: 0 });
    setTotIdx(0);
    setTotSelfPick(null);
    setTotPeerPick(null);
    setTotStats({ matches: 0, total: 0 });
    totScoredIdxRef.current = -1;
    setTdCard(null);
    setCustomTdText('');
    setCustomTdError(null);
    setGameSessionActive(false);
  }

  // Mark session active whenever drawer is opened so minimizing allows jumping right back in
  useEffect(() => {
    if (open) {
      setGameSessionActive(true);
    }
  }, [open]);

  // Allow Escape key to minimize back to chat cleanly
  useEffect(() => {
    if (!open) return;
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        onMinimize();
      }
    }
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onMinimize]);

  // Report active minimized game label to ChatScreen
  useEffect(() => {
    onActiveGameChange?.(gameSessionActive ? GAME_LABELS_BN[activeTab] : null);
  }, [activeTab, gameSessionActive, onActiveGameChange]);

  // Handle external End Game click from ChatScreen's minimized bar
  useEffect(() => {
    if (endSignal !== lastEndSignalRef.current) {
      lastEndSignalRef.current = endSignal;
      const endedTab = activeTab;
      resetAllGameStates();
      onSendGameEvent(endedTab, 'end');
    }
  }, [activeTab, endSignal, onSendGameEvent]);

  // Update Tic-Tac-Toe scores once per finished round
  useEffect(() => {
    if (!tttResult.winner || tttResult.winner === 'draw' || roundScoredRef.current || !mySymbol) {
      return;
    }
    roundScoredRef.current = true;
    if (tttResult.winner === mySymbol) {
      setTttScores((s) => ({ ...s, self: s.self + 1 }));
    } else {
      setTttScores((s) => ({ ...s, peer: s.peer + 1 }));
    }
  }, [mySymbol, tttResult.winner]);

  // Update This-or-That compatibility score when both players pick
  useEffect(() => {
    if (totSelfPick && totPeerPick && totScoredIdxRef.current !== totIdx) {
      totScoredIdxRef.current = totIdx;
      setTotStats((prev) => ({
        matches: prev.matches + (totSelfPick === totPeerPick ? 1 : 0),
        total: prev.total + 1,
      }));
    }
  }, [totIdx, totPeerPick, totSelfPick]);

  // Sync incoming peer game events (runs even while drawer is closed so state stays accurate!)
  useEffect(() => {
    if (!lastGameEvent || lastGameEvent.seq === lastHandledSeqRef.current) return;
    lastHandledSeqRef.current = lastGameEvent.seq;

    const { game, action, payload } = lastGameEvent.packet;

    if (action === 'end') {
      resetAllGameStates();
      return;
    }

    setGameSessionActive(true);

    if (game === 'ttt') {
      setActiveTab('ttt');
      if (action === 'reset') {
        roundScoredRef.current = false;
        setBoard(Array(9).fill(null));
        setMySymbol(null);
        setTurn('X');
        return;
      }
      if (action === 'move' && typeof payload?.index === 'number') {
        const idx = payload.index;
        const symbol = payload.symbol === 'O' ? 'O' : 'X';
        setMySymbol((prev) => prev ?? (symbol === 'X' ? 'O' : 'X'));
        setBoard((prev) => {
          if (idx < 0 || idx > 8 || prev[idx] !== null) return prev;
          const next = [...prev];
          next[idx] = symbol;
          return next;
        });
        setTurn(symbol === 'X' ? 'O' : 'X');
      }
    } else if (game === 'this_or_that') {
      setActiveTab('this_or_that');
      if (action === 'pick' && typeof payload?.questionIdx === 'number') {
        const qIdx = payload.questionIdx % THIS_OR_THAT_QUESTIONS.length;
        const choice = payload.choice === 'b' ? 'b' : 'a';
        if (qIdx !== totIdx) {
          setTotIdx(qIdx);
          setTotSelfPick(null);
          setTotPeerPick(choice);
        } else {
          setTotPeerPick(choice);
        }
      } else if (action === 'next' && typeof payload?.questionIdx === 'number') {
        const nextIdx = payload.questionIdx % THIS_OR_THAT_QUESTIONS.length;
        setTotIdx(nextIdx);
        setTotSelfPick(null);
        setTotPeerPick(null);
      }
    } else if (game === 'truth_dare') {
      setActiveTab('truth_dare');
      if (action === 'draw' && typeof payload?.cardId === 'string') {
        const found = TRUTH_DARE_DECK.find((c) => c.id === payload.cardId);
        if (found) {
          setTdCard({ card: found, drawnBy: 'peer', isCustom: false });
        }
      } else if (action === 'custom' && typeof payload?.text === 'string') {
        const cleanText = payload.text.trim();
        const check = inspectMessage(cleanText);
        if (check.allowed) {
          const kind = payload.kind === 'dare' ? 'dare' : 'truth';
          setTdCard({
            card: { id: `custom-${Date.now()}`, kind, text: cleanText },
            drawnBy: 'peer',
            isCustom: true,
          });
        }
      }
    }
  }, [lastGameEvent, totIdx]);

  if (!open) return null;

  function handleTttCellClick(index: number) {
    if (peerDisconnected || tttResult.winner || board[index] !== null) return;

    const assignedSymbol: 'X' | 'O' = mySymbol ?? 'X';
    if (turn !== assignedSymbol) return;

    const nextBoard = [...board];
    nextBoard[index] = assignedSymbol;

    if (!mySymbol) setMySymbol(assignedSymbol);
    setBoard(nextBoard);
    setTurn(assignedSymbol === 'X' ? 'O' : 'X');

    onSendGameEvent('ttt', 'move', {
      index,
      symbol: assignedSymbol,
      board: nextBoard,
    });
  }

  function handleTttReset() {
    roundScoredRef.current = false;
    setBoard(Array(9).fill(null));
    setMySymbol(null);
    setTurn('X');
    onSendGameEvent('ttt', 'reset');
  }

  function handleTotPick(choice: 'a' | 'b') {
    if (peerDisconnected || totSelfPick) return;
    setTotSelfPick(choice);
    onSendGameEvent('this_or_that', 'pick', { questionIdx: totIdx, choice });
  }

  function handleTotNext() {
    const nextIdx = (totIdx + 1) % THIS_OR_THAT_QUESTIONS.length;
    setTotIdx(nextIdx);
    setTotSelfPick(null);
    setTotPeerPick(null);
    onSendGameEvent('this_or_that', 'next', { questionIdx: nextIdx });
  }

  function handleDrawTruthDare(kind: 'truth' | 'dare') {
    if (peerDisconnected) return;
    setCustomTdError(null);
    const pool = TRUTH_DARE_DECK.filter((c) => c.kind === kind && c.id !== tdCard?.card.id);
    const picked = pool[Math.floor(Math.random() * pool.length)] ?? TRUTH_DARE_DECK[0];
    setTdCard({ card: picked, drawnBy: 'self', isCustom: false });
    onSendGameEvent('truth_dare', 'draw', { cardId: picked.id });
  }

  function handleSendCustomTruthDare(e: React.FormEvent) {
    e.preventDefault();
    if (peerDisconnected) return;
    const trimmed = customTdText.trim();
    if (trimmed.length === 0) return;

    const check = inspectMessage(trimmed);
    if (!check.allowed) {
      setCustomTdError(check.warningBn ?? 'এই প্রশ্নটি পাঠানো যাবে না।');
      return;
    }

    setCustomTdError(null);
    const customCard: TruthDareCard = {
      id: `custom-${Date.now()}`,
      kind: customTdKind,
      text: trimmed,
    };
    setTdCard({ card: customCard, drawnBy: 'self', isCustom: true });
    setCustomTdText('');
    onSendGameEvent('truth_dare', 'custom', {
      kind: customTdKind,
      text: trimmed,
    });
  }

  function handleEndAndClose() {
    const endedTab = activeTab;
    resetAllGameStates();
    onSendGameEvent(endedTab, 'end');
    onEndGame();
  }

  const currentTot = THIS_OR_THAT_QUESTIONS[totIdx % THIS_OR_THAT_QUESTIONS.length];
  const isMyTttTurn = !tttResult.winner && (mySymbol === null || turn === mySymbol);
  const compatPct =
    totStats.total > 0 ? Math.round((totStats.matches / totStats.total) * 100) : null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={BN_COPY.chat.gamesTitle}
      className="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-4"
      style={{ backgroundColor: 'var(--backdrop)' }}
      onClick={onMinimize}
    >
      <div
        className="editorial-card animate-bubble relative flex max-h-[88dvh] w-full flex-col overflow-hidden rounded-t-[24px] sm:max-w-[24.5rem] sm:rounded-[20px]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile Bottom-Sheet Grab Indicator */}
        <div className="flex justify-center bg-[var(--bg)] pt-2.5 pb-1 sm:hidden" aria-hidden="true">
          <span className="h-1 w-10 rounded-full bg-[var(--muted)]/35" />
        </div>

        {/* Fixed Top Header (Always Accessible on Mobile & Desktop!) */}
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[var(--line-soft)] bg-[var(--bg)] px-4 py-3 sm:px-5 sm:py-3.5">
          <div className="flex min-w-0 items-center gap-2">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[var(--accent)]/15 text-[var(--accent)]">
              <Sparkles className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <h2 className="truncate text-[15px] font-semibold text-[var(--text)]">
                {BN_COPY.chat.gamesTitle}
              </h2>
              <p className="truncate text-[11px] text-[var(--second)]">
                {peerName}-এর সাথে লাইভ খেলা
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {/* Minimize Button: Back to chat, keep game running! */}
            <button
              type="button"
              onClick={onMinimize}
              title="চ্যাটে ফিরো (খেলা চালু থাকবে)"
              aria-label="মিনিমাইজ করে চ্যাটে ফিরুন"
              className="inline-flex h-9 cursor-pointer items-center gap-1 rounded-[11px] bg-[var(--raised)] px-3 text-xs font-semibold text-[var(--text)] transition hover:bg-[var(--press)] active:scale-[0.96]"
            >
              <Minus className="h-3.5 w-3.5" />
              <span>চ্যাটে ফিরো</span>
            </button>

            {/* End / Close Button: Permanently end & reset game */}
            <button
              type="button"
              onClick={handleEndAndClose}
              title="খেলা শেষ করে বন্ধ করুন"
              aria-label="খেলা শেষ করুন"
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-[11px] bg-rose-500/14 text-[var(--danger)] transition hover:bg-rose-500/24 active:scale-[0.95]"
            >
              <X className="h-4.5 w-4.5" />
            </button>
          </div>
        </div>

        {/* Scrollable Game Body (Safe-Area Bottom Padding on Phones) */}
        <div className="chat-scroll flex-1 overflow-y-auto px-4 pt-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:p-5">

        {/* 3 Mini-Game Tabs (Thumb-Friendly Height on Mobile) */}
        <div className="mb-4 grid grid-cols-3 gap-1 rounded-[12px] bg-[var(--raised)] p-1 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setActiveTab('ttt')}
            className={`flex h-9 cursor-pointer items-center justify-center gap-1 rounded-[9px] transition sm:h-8 ${
              activeTab === 'ttt'
                ? 'bg-[var(--bg)] text-[var(--text)] shadow-xs'
                : 'text-[var(--second)] hover:text-[var(--text)]'
            }`}
          >
            <Grid3X3 className="h-3.5 w-3.5" />
            <span>কাটাকুটি</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('this_or_that')}
            className={`flex h-9 cursor-pointer items-center justify-center gap-1 rounded-[9px] transition sm:h-8 ${
              activeTab === 'this_or_that'
                ? 'bg-[var(--bg)] text-[var(--text)] shadow-xs'
                : 'text-[var(--second)] hover:text-[var(--text)]'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>পছন্দ</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('truth_dare')}
            className={`flex h-9 cursor-pointer items-center justify-center gap-1 rounded-[9px] transition sm:h-8 ${
              activeTab === 'truth_dare'
                ? 'bg-[var(--bg)] text-[var(--text)] shadow-xs'
                : 'text-[var(--second)] hover:text-[var(--text)]'
            }`}
          >
            <Dices className="h-3.5 w-3.5" />
            <span>সত্য/সাহস</span>
          </button>
        </div>

        {/* ============================================================== */}
        {/* TAB 1: TIC-TAC-TOE (কাটাকুটি)                                   */}
        {/* ============================================================== */}
        {activeTab === 'ttt' && (
          <div className="space-y-3.5">
            <div className="flex items-center justify-between rounded-[12px] bg-[var(--raised)] px-3.5 py-2 text-xs">
              <span className="font-semibold text-[var(--text)]">
                তুমি ({mySymbol ?? 'X'}):{' '}
                <span className="tabular-nums text-[var(--accent)]">
                  {toBengaliDigits(tttScores.self)}
                </span>
              </span>
              <span className="font-medium text-[var(--second)]">
                {tttResult.winner === 'draw'
                  ? 'ড্র হয়েছে!'
                  : tttResult.winner
                    ? tttResult.winner === mySymbol
                      ? 'তুমি জিতেছো! 🎉'
                      : 'সঙ্গী জিতেছে!'
                    : isMyTttTurn
                      ? 'তোমার চাল'
                      : 'সঙ্গীর চাল...'}
              </span>
              <span className="font-semibold text-[var(--text)]">
                সঙ্গী:{' '}
                <span className="tabular-nums text-[var(--verified)]">
                  {toBengaliDigits(tttScores.peer)}
                </span>
              </span>
            </div>

            <div className="mx-auto grid max-w-[15rem] grid-cols-3 gap-2">
              {board.map((cell, i) => {
                const isWinCell = tttResult.line.includes(i);
                return (
                  <button
                    key={i}
                    type="button"
                    disabled={peerDisconnected || Boolean(cell) || Boolean(tttResult.winner) || !isMyTttTurn}
                    onClick={() => handleTttCellClick(i)}
                    className={`flex aspect-square cursor-pointer items-center justify-center rounded-[14px] border text-2xl font-bold transition active:scale-[0.95] disabled:cursor-default ${
                      isWinCell
                        ? 'border-[var(--accent)] bg-[var(--accent)]/20 text-[var(--accent)]'
                        : 'border-[var(--line-soft)] bg-[var(--raised)] hover:bg-[var(--press)]'
                    } ${
                      cell === 'X'
                        ? 'text-emerald-500 dark:text-emerald-400'
                        : cell === 'O'
                          ? 'text-sky-500 dark:text-sky-400'
                          : ''
                    }`}
                  >
                    {cell ?? ''}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={handleTttReset}
              className="flex h-10 w-full cursor-pointer items-center justify-center gap-1.5 rounded-[12px] bg-[var(--raised)] text-xs font-semibold text-[var(--text)] transition hover:bg-[var(--press)]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>নতুন বোর্ড শুরু করো</span>
            </button>
          </div>
        )}

        {/* ============================================================== */}
        {/* TAB 2: THIS OR THAT (ক্যাম্পাস পছন্দ কুইজ)                      */}
        {/* ============================================================== */}
        {activeTab === 'this_or_that' && (
          <div className="space-y-3.5">
            <div className="flex items-center justify-between text-xs text-[var(--second)]">
              <span>
                প্রশ্ন {toBengaliDigits(totIdx + 1)}/{toBengaliDigits(THIS_OR_THAT_QUESTIONS.length)}
              </span>
              {compatPct !== null && (
                <span className="rounded-full bg-[var(--accent)]/15 px-2.5 py-0.5 font-semibold text-[var(--accent)] tabular-nums">
                  মিল: {toBengaliDigits(compatPct)}%
                </span>
              )}
            </div>

            <p className="text-center text-sm font-semibold text-[var(--text)]">
              কোনটা বেছে নেবে? (দুজনেই বেছে নিলে উত্তর দেখাবে!)
            </p>

            <div className="grid grid-cols-2 gap-2.5">
              {(['a', 'b'] as const).map((opt) => {
                const label = opt === 'a' ? currentTot.a : currentTot.b;
                const pickedBySelf = totSelfPick === opt;
                const bothPicked = Boolean(totSelfPick && totPeerPick);
                const pickedByPeer = bothPicked && totPeerPick === opt;

                return (
                  <button
                    key={opt}
                    type="button"
                    disabled={peerDisconnected || Boolean(totSelfPick)}
                    onClick={() => handleTotPick(opt)}
                    className={`flex min-h-[5.5rem] cursor-pointer flex-col items-center justify-center gap-1.5 rounded-[14px] border p-3 text-center text-xs font-semibold transition active:scale-[0.97] disabled:cursor-default ${
                      pickedBySelf
                        ? 'border-[var(--accent)] bg-[var(--accent)]/15 text-[var(--text)]'
                        : 'border-[var(--line-soft)] bg-[var(--raised)] text-[var(--text)] hover:bg-[var(--press)]'
                    }`}
                  >
                    <span className="text-[13.5px] leading-snug">{label}</span>
                    {bothPicked && (
                      <span className="flex flex-wrap justify-center gap-1 text-[10px]">
                        {pickedBySelf && (
                          <span className="rounded-full bg-[var(--accent)] px-1.5 py-0.5 text-white">
                            তুমি
                          </span>
                        )}
                        {pickedByPeer && (
                          <span className="rounded-full bg-[var(--verified)] px-1.5 py-0.5 text-white">
                            সঙ্গী
                          </span>
                        )}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="min-h-[24px] text-center text-xs font-medium">
              {totSelfPick && totPeerPick ? (
                <span
                  className={
                    totSelfPick === totPeerPick
                      ? 'font-semibold text-[var(--accent)]'
                      : 'text-[var(--second)]'
                  }
                >
                  {totSelfPick === totPeerPick
                    ? 'বাহ! দুজনের পছন্দ একদম মিলে গেছে! ✨'
                    : 'ভিন্ন পছন্দ! আড্ডায় জমে উঠবে 😄'}
                </span>
              ) : totSelfPick ? (
                <span className="text-[var(--second)]">সঙ্গীর উত্তরের অপেক্ষায়...</span>
              ) : totPeerPick ? (
                <span className="text-[var(--accent)]">সঙ্গী উত্তর দিয়েছে — এবার তোমার পালা!</span>
              ) : null}
            </div>

            <button
              type="button"
              onClick={handleTotNext}
              className="flex h-10 w-full cursor-pointer items-center justify-center gap-1.5 rounded-[12px] bg-[var(--accent)] text-xs font-semibold text-white transition hover:bg-[var(--accent-press)]"
            >
              <span>পরের প্রশ্ন</span>
            </button>
          </div>
        )}

        {/* ============================================================== */}
        {/* TAB 3: TRUTH OR DARE (ক্যাম্পাস এডিশন)                         */}
        {/* ============================================================== */}
        {activeTab === 'truth_dare' && (
          <div className="space-y-3.5">
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={peerDisconnected}
                onClick={() => handleDrawTruthDare('truth')}
                className="h-11 cursor-pointer rounded-[12px] bg-[var(--accent)] text-sm font-semibold text-white transition hover:bg-[var(--accent-press)] active:scale-[0.97] disabled:opacity-50"
              >
                সত্য (Truth)
              </button>
              <button
                type="button"
                disabled={peerDisconnected}
                onClick={() => handleDrawTruthDare('dare')}
                className="h-11 cursor-pointer rounded-[12px] border border-[var(--line-soft)] bg-[var(--raised)] text-sm font-semibold text-[var(--text)] transition hover:bg-[var(--press)] active:scale-[0.97] disabled:opacity-50"
              >
                সাহস (Dare)
              </button>
            </div>

            {tdCard ? (
              <div className="animate-bubble rounded-[16px] border border-[var(--line-soft)] bg-[var(--raised)] p-4 text-center">
                <span
                  className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                    tdCard.card.kind === 'truth'
                      ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300'
                      : 'bg-amber-500/15 text-amber-600 dark:text-amber-300'
                  }`}
                >
                  {tdCard.isCustom ? 'নিজস্ব ' : ''}
                  {tdCard.card.kind === 'truth' ? 'সত্য কার্ড' : 'সাহস কার্ড'} •{' '}
                  {tdCard.drawnBy === 'self'
                    ? tdCard.isCustom
                      ? 'তুমি পাঠিয়েছো'
                      : 'তুমি তুলেছো'
                    : tdCard.isCustom
                      ? 'সঙ্গী পাঠিয়েছে'
                      : 'সঙ্গী তুলেছে'}
                </span>
                <p className="mt-2.5 text-sm font-medium leading-[1.65] [overflow-wrap:anywhere] text-[var(--text)]">
                  {tdCard.card.text}
                </p>
                <button
                  type="button"
                  disabled={peerDisconnected}
                  onClick={() => {
                    onSendChatPrompt(
                      `${tdCard.card.kind === 'truth' ? '[সত্য]' : '[সাহস]'} ${tdCard.card.text}`
                    );
                    onMinimize();
                  }}
                  className="mt-3 inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-[10px] bg-[var(--bg)] px-3 text-xs font-semibold text-[var(--text)] transition hover:bg-[var(--press)]"
                >
                  <Send className="h-3 w-3" />
                  <span>চ্যাটে পাঠাও</span>
                </button>
              </div>
            ) : (
              <p className="rounded-[14px] bg-[var(--raised)] px-4 py-5 text-center text-xs leading-relaxed text-[var(--second)]">
                র‍্যান্ডম কার্ড তুলতে ওপরের বাটনে চাপো, অথবা নিচে নিজের প্রশ্ন লিখে সঙ্গীকে পাঠাও!
              </p>
            )}

            {/* Custom Truth / Dare Question Composer */}
            <form
              onSubmit={handleSendCustomTruthDare}
              className="space-y-2 rounded-[14px] border border-[var(--line-soft)] bg-[var(--raised)]/65 p-3"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11.5px] font-semibold text-[var(--text)]">
                  নিজের প্রশ্ন / চ্যালেঞ্জ পাঠাও
                </span>
                <div className="inline-flex rounded-lg bg-[var(--bg)] p-0.5 text-[11px] font-semibold">
                  <button
                    type="button"
                    onClick={() => setCustomTdKind('truth')}
                    className={`cursor-pointer rounded-md px-2 py-0.5 transition ${
                      customTdKind === 'truth'
                        ? 'bg-[var(--accent)] text-white'
                        : 'text-[var(--second)] hover:text-[var(--text)]'
                    }`}
                  >
                    সত্য
                  </button>
                  <button
                    type="button"
                    onClick={() => setCustomTdKind('dare')}
                    className={`cursor-pointer rounded-md px-2 py-0.5 transition ${
                      customTdKind === 'dare'
                        ? 'bg-amber-600 text-white'
                        : 'text-[var(--second)] hover:text-[var(--text)]'
                    }`}
                  >
                    সাহস
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  disabled={peerDisconnected}
                  value={customTdText}
                  onChange={(e) => {
                    setCustomTdText(e.target.value);
                    if (customTdError) setCustomTdError(null);
                  }}
                  placeholder={
                    customTdKind === 'truth'
                      ? 'তোমার সত্যের প্রশ্ন লিখো...'
                      : 'তোমার সাহসের চ্যালেঞ্জ লিখো...'
                  }
                  className="h-10 min-w-0 flex-1 rounded-[10px] border border-[var(--line-soft)] bg-[var(--bg)] px-3 text-[16px] text-[var(--text)] outline-none placeholder:text-[var(--muted)] focus:border-[var(--accent)] disabled:opacity-50 sm:h-9 sm:text-xs"
                />
                <button
                  type="submit"
                  disabled={peerDisconnected || customTdText.trim().length === 0}
                  className="inline-flex h-10 shrink-0 cursor-pointer items-center gap-1 rounded-[10px] bg-[var(--accent)] px-3.5 text-xs font-semibold text-white transition hover:bg-[var(--accent-press)] active:scale-[0.96] disabled:cursor-not-allowed disabled:opacity-45 sm:h-9 sm:px-3"
                >
                  <Send className="h-3.5 w-3.5" />
                  <span>পাঠাও</span>
                </button>
              </div>

              {customTdError && (
                <p role="alert" className="text-[11px] font-medium text-[var(--danger)]">
                  {customTdError}
                </p>
              )}
            </form>
          </div>
        )}
        </div>
      </div>
    </div>
  );
}
