'use client';

import React, { useEffect, useState } from 'react';
import { Clock, ShieldAlert } from 'lucide-react';
import { ButexCampusScene } from '@/components/campus/ButexCampusScene';
import type { BanState } from '@/hooks/useAnonymousChat';
import { toBengaliDigits } from '@/lib/i18n/bn';

interface BannedScreenProps {
  banState: BanState;
}

function getRemainingBn(bannedUntil: string | null): string | null {
  if (!bannedUntil) return null;
  const diffMs = new Date(bannedUntil).getTime() - Date.now();
  if (Number.isNaN(diffMs) || diffMs <= 0) return 'কিছুক্ষণের মধ্যেই চালু হবে';
  const totalMinutes = Math.ceil(diffMs / 60000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `${toBengaliDigits(hours)} ঘণ্টা ${toBengaliDigits(minutes)} মিনিট`;
}

export function BannedScreen({ banState }: BannedScreenProps) {
  const isPermanent = banState.banType === 'permanent';
  const [remainingText, setRemainingText] = useState<string | null>(() =>
    getRemainingBn(banState.bannedUntil)
  );

  useEffect(() => {
    if (isPermanent || !banState.bannedUntil) return;
    const interval = setInterval(() => {
      setRemainingText(getRemainingBn(banState.bannedUntil));
    }, 30000);
    return () => clearInterval(interval);
  }, [banState.bannedUntil, isPermanent]);

  return (
    <div className="relative flex min-h-dvh flex-col items-center justify-center overflow-hidden px-4 py-8">
      <ButexCampusScene dimmed />

      <div className="editorial-card animate-bubble relative z-10 w-full max-w-md rounded-[20px] p-6 text-center sm:p-8">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--raised)] text-[var(--danger)]">
          <ShieldAlert className="h-7 w-7" />
        </div>

        <h1 className="text-xl font-semibold leading-snug text-[var(--text)] sm:text-2xl">
          {isPermanent
            ? 'এই ডিভাইস থেকে প্রবেশ স্থায়ীভাবে বন্ধ করা হয়েছে'
            : 'আপনার ডিভাইস সাময়িকভাবে সীমাবদ্ধ করা হয়েছে'}
        </h1>

        <p className="mt-2.5 text-sm leading-[1.7] text-[var(--second)]">
          {isPermanent
            ? 'গুরুতর হয়রানি, অশালীন আচরণ বা বারবার কমিউনিটি নীতিমালা লঙ্ঘনের কারণে সুতোতলায় আপনার ডিভাইসটি সীমাবদ্ধ করা হয়েছে।'
            : 'কমিউনিটি নীতিমালা লঙ্ঘন অথবা একাধিক ব্যবহারকারীর রিপোর্টের কারণে এই ডিভাইস থেকে ১২ থেকে ২৪ ঘণ্টার জন্য চ্যাট বন্ধ রয়েছে। সময় শেষ হলে স্বয়ংক্রিয়ভাবে আবার চালু হবে।'}
        </p>

        {!isPermanent && remainingText && (
          <div className="mt-5 inline-flex items-center gap-2 rounded-[12px] bg-[var(--raised)] px-4 py-2.5 text-xs font-semibold text-[var(--text)] sm:text-sm">
            <Clock className="h-4 w-4 shrink-0 text-[var(--accent)]" />
            <span>পুনরায় চালুর সম্ভাব্য সময় বাকি: {remainingText}</span>
          </div>
        )}
      </div>
    </div>
  );
}
