'use client';

import React from 'react';
import Link from 'next/link';
import { Moon, Sun, Sunset } from 'lucide-react';
import { SutotolaLogo } from '@/components/brand/SutotolaLogo';
import { useTheme } from '@/components/providers/ThemeProvider';
import { BN_COPY } from '@/lib/i18n/bn';

interface TopBarProps {
  /** Optional class override (e.g. hide on mobile inside full-bleed chat room) */
  className?: string;
}

export function TopBar({ className = '' }: TopBarProps) {
  const { light, mounted, cycleLight } = useTheme();

  const lightIcon =
    light === 'day' ? (
      <Sun className="h-4 w-4 text-amber-500" />
    ) : light === 'evening' ? (
      <Sunset className="h-4 w-4 text-orange-500" />
    ) : (
      <Moon className="h-4 w-4 text-amber-200" />
    );

  const lightLabel = BN_COPY.header.lightLabels[light];

  return (
    <header
      className={`relative z-20 flex w-full items-center justify-between px-4 pt-3.5 sm:px-6 sm:pt-4 ${className}`}
    >
      {/* Left: Brand Logo + Wordmark + Subtle Creator Credit */}
      <Link
        href="/"
        className="group inline-flex items-center gap-2.5 rounded-xl py-1 pr-2 transition hover:opacity-90"
      >
        <SutotolaLogo size={38} className="shrink-0 transition-transform duration-300 group-hover:scale-105" />
        <div className="flex flex-col leading-none">
          <span className="sky-halo text-[1.15rem] font-semibold tracking-tight text-[var(--text)] sm:text-[1.25rem]">
            {BN_COPY.header.brandName}
          </span>
          <span className="sky-halo mt-0.5 text-[9.5px] font-medium tracking-[0.04em] text-[var(--second)]/85 sm:text-[10px]">
            crafted by Tanvir
          </span>
        </div>
      </Link>

      {/* Right: Subtle About link + 3-mode Day/Evening/Night Pill */}
      <div className="flex items-center gap-2">
        <Link
          href="/about"
          className="top-pill inline-flex h-9 items-center rounded-[10px] px-3 text-xs font-medium text-[var(--second)] transition hover:text-[var(--text)] sm:text-[13px]"
        >
          {BN_COPY.header.aboutLink}
        </Link>

        <button
          type="button"
          onClick={cycleLight}
          aria-label={BN_COPY.header.lightToggleAria}
          title={lightLabel}
          className="top-pill inline-flex h-9 min-w-[38px] cursor-pointer items-center justify-center gap-1.5 rounded-[10px] px-2.5 text-[13px] font-medium text-[var(--text)] transition hover:scale-[1.02] active:scale-[0.97] sm:min-w-[88px] sm:px-3"
        >
          {mounted ? (
            <>
              {lightIcon}
              <span className="hidden sm:inline">{lightLabel}</span>
            </>
          ) : (
            <span className="h-4 w-4 rounded-full bg-amber-300/50" />
          )}
        </button>
      </div>
    </header>
  );
}
