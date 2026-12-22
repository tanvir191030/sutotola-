'use client';

import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { BN_COPY } from '@/lib/i18n/bn';

interface ReportModalProps {
  open: boolean;
  peerName?: string;
  onConfirm: (reasonId: string) => void;
  onClose: () => void;
}

export function ReportModal({ open, peerName, onConfirm, onClose }: ReportModalProps) {
  const [selectedReason, setSelectedReason] = useState<string>('harassment');

  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={BN_COPY.reportModal.title}
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: 'var(--backdrop)' }}
      onClick={onClose}
    >
      <div
        className="editorial-card animate-bubble w-full max-w-[27rem] rounded-[20px] p-5 sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-2 flex items-start justify-between gap-3">
          <h2 className="text-lg font-semibold text-[var(--text)]">
            {peerName ? `${peerName}-কে রিপোর্ট` : BN_COPY.reportModal.title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={BN_COPY.reportModal.cancelCta}
            className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[var(--raised)] text-[var(--second)] hover:text-[var(--text)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mb-4 text-[13px] leading-[1.6] text-[var(--second)]">
          {BN_COPY.reportModal.subtitle}
        </p>

        <div className="mb-5 space-y-2">
          {BN_COPY.reportModal.reasons.map((reason) => {
            const active = selectedReason === reason.id;
            return (
              <button
                key={reason.id}
                type="button"
                onClick={() => setSelectedReason(reason.id)}
                className={`flex w-full cursor-pointer items-center justify-between rounded-[12px] border px-3.5 py-2.5 text-left text-sm font-medium transition ${
                  active
                    ? 'border-[var(--danger)] bg-rose-500/8 text-[var(--text)]'
                    : 'border-[var(--line-soft)] bg-[var(--raised)] text-[var(--second)] hover:text-[var(--text)]'
                }`}
              >
                <span>{reason.label}</span>
                <span
                  className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                    active ? 'border-[var(--danger)] bg-[var(--danger)]' : 'border-[var(--muted)]/50'
                  }`}
                >
                  {active && <span className="h-1.5 w-1.5 rounded-full bg-white" />}
                </span>
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="h-11 cursor-pointer rounded-[12px] bg-[var(--raised)] px-4 text-sm font-medium text-[var(--text)] transition hover:bg-[var(--press)]"
          >
            {BN_COPY.reportModal.cancelCta}
          </button>
          <button
            type="button"
            onClick={() => onConfirm(selectedReason)}
            className="h-11 cursor-pointer rounded-[12px] bg-[var(--danger)] px-4 text-sm font-semibold text-white transition hover:brightness-110 active:scale-[0.98]"
          >
            {BN_COPY.reportModal.confirmCta}
          </button>
        </div>
      </div>
    </div>
  );
}
