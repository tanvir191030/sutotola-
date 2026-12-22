'use client';

import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import { useTheme } from '@/components/providers/ThemeProvider';
import { CHAT_BACKGROUNDS, type ChatBackgroundId } from '@/lib/chat/backgrounds';
import { BN_COPY } from '@/lib/i18n/bn';

interface ThemeGridProps {
  activeId: ChatBackgroundId;
  onSelect: (id: ChatBackgroundId) => void;
}

function ThemeThumbArt({
  id,
  accent,
  isNight,
}: {
  id: ChatBackgroundId;
  accent: string;
  isNight: boolean;
}) {
  return (
    <div
      className="relative aspect-[1.52/1] w-full overflow-hidden rounded-[10px] border border-black/5 dark:border-white/10"
      style={{
        background:
          id === 'shadharon'
            ? isNight
              ? '#18201d'
              : '#f1f4f2'
            : id === 'butex_math'
              ? isNight
                ? 'linear-gradient(180deg, #16233b 0%, #1d3a2f 100%)'
                : 'linear-gradient(180deg, #cfe6ec 0%, #d8ecd8 100%)'
              : id === 'godhuli_bikel'
                ? 'linear-gradient(180deg, #f5cdac 0%, #e8a77f 100%)'
                : id === 'campus_night'
                  ? 'linear-gradient(180deg, #101c36 0%, #1c3157 100%)'
                  : id === 'brishti_sondha'
                    ? isNight
                      ? 'linear-gradient(180deg, #111f38 0%, #1d3354 100%)'
                      : 'linear-gradient(180deg, #e5ecf6 0%, #cdd9ec 100%)'
                    : isNight
                      ? '#1a1822'
                      : '#f8efe6',
      }}
    >
      {/* Miniature Scene Vector Art */}
      {id === 'butex_math' && (
        <svg viewBox="0 0 120 78" className="absolute inset-0 h-full w-full" aria-hidden="true">
          <rect x="10" y="28" width="58" height="34" fill={isNight ? '#64748b' : '#f8fafc'} />
          <rect x="69" y="14" width="14" height="48" fill="#0284c7" />
          <rect x="84" y="18" width="24" height="44" fill={isNight ? '#64748b' : '#f8fafc'} />
          <circle cx="32" cy="56" r="10" fill="#2f7c46" />
          <circle cx="102" cy="52" r="14" fill="#2f7c46" />
          <rect x="0" y="61" width="120" height="17" fill="#6b9445" />
        </svg>
      )}

      {id === 'godhuli_bikel' && (
        <svg viewBox="0 0 120 78" className="absolute inset-0 h-full w-full" aria-hidden="true">
          <circle cx="62" cy="34" r="14" fill="#f4693c" opacity="0.7" />
          <rect x="14" y="34" width="54" height="30" fill="#b4532f" opacity="0.72" />
          <rect x="70" y="20" width="14" height="44" fill="#7c2d12" opacity="0.78" />
          <rect x="86" y="24" width="22" height="40" fill="#b4532f" opacity="0.72" />
          <circle cx="34" cy="56" r="11" fill="#7c2d12" opacity="0.75" />
          <rect x="0" y="62" width="120" height="16" fill="#78350f" opacity="0.6" />
        </svg>
      )}

      {id === 'campus_night' && (
        <svg viewBox="0 0 120 78" className="absolute inset-0 h-full w-full" aria-hidden="true">
          <circle cx="98" cy="14" r="5" fill="#fef08a" />
          <rect x="12" y="32" width="54" height="32" fill="#273a5e" />
          <rect x="68" y="18" width="14" height="46" fill="#0369a1" />
          <rect x="84" y="22" width="24" height="42" fill="#273a5e" />
          <rect x="18" y="40" width="7" height="4" fill="#ffd977" />
          <rect x="34" y="40" width="7" height="4" fill="#ffd977" />
          <rect x="48" y="48" width="7" height="4" fill="#ffd977" />
          <rect x="90" y="38" width="8" height="4" fill="#ffd977" />
          <rect x="0" y="62" width="120" height="16" fill="#0f172a" />
        </svg>
      )}

      {id === 'brishti_sondha' && (
        <svg viewBox="0 0 120 78" className="absolute inset-0 h-full w-full" aria-hidden="true">
          <g stroke={isNight ? '#93c5fd' : '#64748b'} strokeWidth="1" strokeOpacity="0.5">
            <line x1="22" y1="6" x2="18" y2="20" />
            <line x1="48" y1="10" x2="44" y2="24" />
            <line x1="88" y1="8" x2="84" y2="22" />
            <line x1="104" y1="22" x2="100" y2="36" />
          </g>
          <path d="M44 46 A18 14 0 0 1 80 46 Z" fill="#c8202f" />
          <line x1="62" y1="46" x2="62" y2="62" stroke="#334155" strokeWidth="1.5" />
          <circle cx="18" cy="60" r="14" fill="#4f7768" />
          <circle cx="104" cy="58" r="16" fill="#4f7768" />
          <rect x="0" y="64" width="120" height="14" fill="#475569" opacity="0.65" />
        </svg>
      )}

      {id === 'textile_doodle' && (
        <svg viewBox="0 0 120 78" className="absolute inset-0 h-full w-full" aria-hidden="true">
          <g
            fill="none"
            stroke={isNight ? '#f59e0b' : '#b8523b'}
            strokeWidth="1.3"
            strokeOpacity="0.45"
            strokeLinecap="round"
          >
            <rect x="16" y="18" width="14" height="20" rx="2" />
            <path d="M14 18 H32 M14 38 H32 M17 24 L29 29 M17 29 L29 34" />
            <path d="M52 24 V44 M58 24 V44 M64 24 V44 M48 28 H68 M48 34 H68 M48 40 H68" />
            <path d="M86 30 H100 V38 C100 41 97 43 93 43 C89 43 86 41 86 38 Z" />
          </g>
        </svg>
      )}

      {/* Badamtola-style Mini Chat Bubble Preview Overlay (Incoming White + Outgoing Theme Accent) */}
      <div className="pointer-events-none absolute inset-0 flex flex-col justify-center gap-1.5 px-2.5">
        <span className="h-3 w-[44%] rounded-full bg-white shadow-xs" />
        <span
          className="ml-auto h-3 w-[48%] rounded-full shadow-xs"
          style={{ backgroundColor: accent }}
        />
      </div>
    </div>
  );
}

/**
 * Reusable 3×2 Illustrated Theme Grid (used directly inside Desktop Chat Sidebar AND Mobile Modal)
 */
export function ThemeGrid({ activeId, onSelect }: ThemeGridProps) {
  const { light } = useTheme();
  const isNight = light === 'night';

  return (
    <div className="grid grid-cols-3 gap-2">
      {CHAT_BACKGROUNDS.map((preset) => {
        const isActive = preset.id === activeId;
        const accent = isNight ? preset.accentNight : preset.accentDay;
        return (
          <button
            key={preset.id}
            type="button"
            onClick={() => onSelect(preset.id)}
            className="group flex cursor-pointer flex-col items-center gap-1 text-center focus:outline-none"
          >
            <div
              className="w-full rounded-[12px] p-[2px] transition-transform duration-150 group-hover:scale-[1.03]"
              style={{
                border: isActive ? `2px solid ${accent}` : '2px solid transparent',
              }}
            >
              <ThemeThumbArt id={preset.id} accent={accent} isNight={isNight} />
            </div>
            <span
              className={`text-[11px] leading-tight ${
                isActive ? 'font-semibold text-[var(--text)]' : 'font-medium text-[var(--second)]'
              }`}
            >
              {preset.title}
            </span>
          </button>
        );
      })}
    </div>
  );
}

interface ChatBackgroundPickerProps {
  open: boolean;
  activeId: ChatBackgroundId;
  onSelect: (id: ChatBackgroundId) => void;
  onClose: () => void;
}

export function ChatBackgroundPicker({
  open,
  activeId,
  onSelect,
  onClose,
}: ChatBackgroundPickerProps) {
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
      aria-label={BN_COPY.chat.sidebarThemeTitle}
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: 'var(--backdrop)' }}
      onClick={onClose}
    >
      <div
        className="editorial-card animate-bubble w-full max-w-sm rounded-[20px] p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-base font-semibold text-[var(--text)]">
            {BN_COPY.chat.sidebarThemeTitle}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={BN_COPY.entryModal.closeAria}
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-[var(--raised)] text-[var(--second)] hover:text-[var(--text)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <ThemeGrid activeId={activeId} onSelect={onSelect} />
      </div>
    </div>
  );
}
