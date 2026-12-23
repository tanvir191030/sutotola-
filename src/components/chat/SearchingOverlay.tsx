'use client';

import React, { useEffect, useState } from 'react';
import { Bike, ShieldCheck, UserRound } from 'lucide-react';
import { ButexCampusScene } from '@/components/campus/ButexCampusScene';
import { TopBar } from '@/components/landing/TopBar';
import { BN_COPY, toBengaliDigits } from '@/lib/i18n/bn';

interface SearchingOverlayProps {
  userTier: 'verified' | 'guest';
  matchFilter: 'verified_only' | 'everyone';
  onlineCount: number;
  onCancel: () => void;
}

function formatClock(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = String(sec % 60).padStart(2, '0');
  return toBengaliDigits(`${m}:${s}`);
}

export function SearchingOverlay({
  userTier,
  matchFilter,
  onlineCount,
  onCancel,
}: SearchingOverlayProps) {
  const [elapsedSec, setElapsedSec] = useState(0);

  useEffect(() => {
    const t = setInterval(() => setElapsedSec((prev) => prev + 1), 1000);
    return () => clearInterval(t);
  }, []);

  return (
    <div className="fixed inset-0 flex h-[100dvh] flex-col justify-between overflow-hidden">
      {/* Live Photo-Faithful BUTEX Campus Scene */}
      <ButexCampusScene />

      {/* Editorial Top Bar */}
      <TopBar />

      {/* Centered Waiting Stack in Upper Sky Area (Badamtola Waiting Stop Style) */}
      <main className="relative z-10 mx-auto flex w-full max-w-lg flex-1 flex-col items-center justify-start px-4 pt-6 text-center sm:pt-12">
        <h1 className="sky-halo animate-rise text-[1.75rem] font-semibold leading-tight text-[var(--text)] sm:text-[2.15rem]">
          {BN_COPY.searching.title}
        </h1>
        <p
          className="sky-halo animate-rise mt-1.5 text-sm text-[var(--second)]"
          style={{ '--delay': '60ms' } as React.CSSProperties}
        >
          {matchFilter === 'verified_only'
            ? BN_COPY.searching.subtitleVerified
            : BN_COPY.searching.subtitleEveryone}
        </p>

        {/* Seated vs Empty Seat Waiting Card */}
        <div
          className="editorial-card animate-rise mt-5 w-full max-w-[23rem] rounded-[18px] p-4"
          style={{ '--delay': '120ms' } as React.CSSProperties}
        >
          <div className="flex items-center justify-center gap-6 py-1">
            {/* Your Seat */}
            <div className="flex flex-col items-center gap-1.5">
              <div className="relative flex h-12 w-12 items-center justify-center rounded-full bg-[#1d6b4a] text-white shadow-sm">
                <Bike className="h-5 w-5" />
                {userTier === 'verified' && (
                  <span
                    className="absolute -right-0.5 -bottom-0.5 flex h-4.5 w-4.5 items-center justify-center rounded-full bg-[#1673b1] text-white ring-2 ring-[var(--bg)]"
                    title={BN_COPY.header.verifiedBadge}
                  >
                    <ShieldCheck className="h-2.5 w-2.5" />
                  </span>
                )}
              </div>
              <span className="text-xs font-medium text-[var(--text)]">
                {BN_COPY.searching.seatYou}
              </span>
            </div>

            {/* Subtle Pulsing Connector */}
            <div className="flex items-center gap-1.5" aria-hidden="true">
              <span
                className="animate-typing-dot h-2 w-2 rounded-full bg-[var(--accent)]"
                style={{ '--dot-delay': '0s' } as React.CSSProperties}
              />
              <span
                className="animate-typing-dot h-2 w-2 rounded-full bg-[var(--accent)]"
                style={{ '--dot-delay': '0.2s' } as React.CSSProperties}
              />
              <span
                className="animate-typing-dot h-2 w-2 rounded-full bg-[var(--accent)]"
                style={{ '--dot-delay': '0.4s' } as React.CSSProperties}
              />
            </div>

            {/* Dashed Empty Partner Seat */}
            <div className="flex flex-col items-center gap-1.5">
              <div className="relative flex h-12 w-12 items-center justify-center rounded-full border-2 border-dashed border-[var(--muted)]/55 bg-[var(--raised)] text-[var(--muted)]">
                <span
                  className="animate-radar absolute inset-0 rounded-full border border-[var(--accent)]/50"
                  style={{ '--radar-delay': '0s' } as React.CSSProperties}
                />
                <UserRound className="h-5 w-5 opacity-70" />
              </div>
              <span className="text-xs font-medium text-[var(--muted)]">
                {BN_COPY.searching.seatWaiting}
              </span>
            </div>
          </div>

          <div className="mt-3 flex items-center justify-between border-t border-[var(--line-soft)] pt-3 text-xs">
            <span className="rounded-full bg-[var(--raised)] px-2.5 py-1 font-medium text-[var(--second)]">
              {matchFilter === 'verified_only'
                ? BN_COPY.searching.filterChipVerified
                : BN_COPY.searching.filterChipEveryone}
            </span>
            <span className="tabular-nums font-semibold text-[var(--text)]">
              {formatClock(elapsedSec)}
            </span>
          </div>
        </div>

        {/* Cancel Action + Live Online Pill */}
        <div
          className="animate-rise mt-4 flex flex-wrap items-center justify-center gap-2.5"
          style={{ '--delay': '180ms' } as React.CSSProperties}
        >
          <button
            type="button"
            onClick={onCancel}
            className="editorial-pill h-10 cursor-pointer rounded-[12px] px-5 text-sm font-medium text-[var(--text)] transition hover:scale-[1.02] active:scale-[0.98]"
          >
            {BN_COPY.searching.cancelCta}
          </button>
          <div
            className="editorial-pill inline-flex h-10 items-center gap-2 rounded-[12px] px-3.5 text-xs font-semibold text-[var(--text)] sm:text-[13px]"
            aria-live="polite"
          >
            <span className="relative flex h-2.5 w-2.5 shrink-0" aria-hidden="true">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500" />
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span>এখন</span>
              <span className="tabular-nums rounded-md bg-emerald-500/18 px-1.5 py-0.5 text-sm font-bold leading-none text-emerald-700 ring-1 ring-emerald-500/30 dark:bg-emerald-400/22 dark:text-emerald-200 dark:ring-emerald-300/35">
                {toBengaliDigits(onlineCount)}
              </span>
              <span>জন সুতোতলায়</span>
            </span>
          </div>
        </div>
      </main>

      {/* Unobtrusive Road Footer */}
      <footer className="relative z-10 flex h-8 items-center justify-center px-4 text-center">
        <p className="text-[12.5px] font-medium text-white/90">
          {BN_COPY.landing.disclaimer}
        </p>
      </footer>
    </div>
  );
}
