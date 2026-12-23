'use client';

import React, { useEffect, useRef } from 'react';
import { useTheme } from '@/components/providers/ThemeProvider';
import { getChatBackgroundPreset, type ChatBackgroundId } from '@/lib/chat/backgrounds';

interface ChatBackgroundCanvasProps {
  backgroundId: ChatBackgroundId;
}

interface RainDrop {
  x: number;
  y: number;
  len: number;
  speed: number;
  opacity: number;
}

function RainStreaksCanvas({ isNight }: { isNight: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let rafId = 0;
    let w = 0;
    let h = 0;
    let drops: RainDrop[] = [];

    function resize() {
      if (!canvas || !ctx) return;
      const parent = canvas.parentElement;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = parent?.clientWidth || window.innerWidth;
      h = parent?.clientHeight || window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const count = Math.min(72, Math.max(28, Math.floor((w * h) / 15000)));
      drops = Array.from({ length: count }, () => ({
        x: Math.random() * (w + 120) - 60,
        y: Math.random() * h,
        len: 12 + Math.random() * 20,
        speed: 4.5 + Math.random() * 5.5,
        opacity: 0.16 + Math.random() * 0.24,
      }));
    }

    function tick(animate: boolean) {
      if (!ctx) return;
      ctx.clearRect(0, 0, w, h);
      ctx.lineCap = 'round';
      for (let i = 0; i < drops.length; i++) {
        const d = drops[i];
        ctx.strokeStyle = isNight
          ? `rgba(147, 197, 253, ${d.opacity})`
          : `rgba(70, 88, 155, ${d.opacity})`;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(d.x, d.y);
        ctx.lineTo(d.x - d.len * 0.2, d.y + d.len);
        ctx.stroke();

        if (animate) {
          d.x -= d.speed * 0.2;
          d.y += d.speed;
          if (d.y > h + 24) {
            d.y = -24;
            d.x = Math.random() * (w + 140);
          }
        }
      }
      if (animate) rafId = window.requestAnimationFrame(() => tick(true));
    }

    resize();
    tick(!reducedMotion);
    window.addEventListener('resize', resize);
    return () => {
      window.removeEventListener('resize', resize);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [isNight]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
    />
  );
}

/**
 * Editorial Chat Paper Background (positioned inside the chat pane, just like Badamtola):
 * Bottom-masked flat-vector illustrations at calm 0.28–0.36 opacity so bubbles remain effortlessly legible.
 */
export const ChatBackgroundCanvas = React.memo(function ChatBackgroundCanvas({
  backgroundId,
}: ChatBackgroundCanvasProps) {
  const { light } = useTheme();
  const isNight = light === 'night';
  const preset = getChatBackgroundPreset(backgroundId);
  const paperColor = isNight ? preset.paperNight : preset.paperDay;

  const maskStyle: React.CSSProperties = {
    WebkitMaskImage: 'linear-gradient(to bottom, transparent 0%, rgba(0,0,0,0.4) 36%, #000 72%)',
    maskImage: 'linear-gradient(to bottom, transparent 0%, rgba(0,0,0,0.4) 36%, #000 72%)',
  };

  // 1. সাধারণ — Pure distraction-free editorial paper
  if (backgroundId === 'shadharon') {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-colors duration-300"
        style={{ backgroundColor: paperColor }}
      />
    );
  }

  // 2. বুটেক্স মাঠ — Subtle bottom-masked BUTEX building & green field illustration
  if (backgroundId === 'butex_math') {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden transition-colors duration-300"
        style={{ backgroundColor: paperColor }}
      >
        <div
          className="absolute inset-x-0 bottom-0 h-[58%]"
          style={{ ...maskStyle, opacity: isNight ? 0.34 : 0.28 }}
        >
          <svg
            viewBox="0 0 800 340"
            preserveAspectRatio="xMidYMax slice"
            className="h-full w-full"
            xmlns="http://www.w3.org/2000/svg"
          >
            {/* Left 3-bay BUTEX silhouette */}
            <rect x="70" y="96" width="380" height="170" fill={isNight ? '#475569' : '#cbd5e1'} />
            <rect x="70" y="250" width="380" height="36" fill={isNight ? '#1e293b' : '#64748b'} />
            {Array.from({ length: 5 }).map((_, row) => (
              <rect
                key={row}
                x="86"
                y={112 + row * 26}
                width="348"
                height="14"
                fill={isNight ? '#1e293b' : '#64748b'}
                opacity="0.7"
              />
            ))}
            {/* Tall Blue Glass Shaft */}
            <rect x="456" y="42" width="64" height="244" fill={isNight ? '#1d4ed8' : '#0284c7'} />
            {/* Right BUTEX Parapet Wing */}
            <rect x="526" y="54" width="128" height="232" fill={isNight ? '#475569' : '#cbd5e1'} />
            <rect x="544" y="58" width="92" height="44" fill={isNight ? '#94a3b8' : '#ffffff'} />
            <text
              x="590"
              y="88"
              textAnchor="middle"
              fill={isNight ? '#0f172a' : '#1e5094'}
              fontSize="20"
              fontWeight="800"
            >
              BUTEX
            </text>
            {/* Courtyard Trees & Green Field */}
            <rect x="0" y="278" width="800" height="62" fill={isNight ? '#1e4633' : '#6b9445'} />
            <circle cx="190" cy="242" r="46" fill={isNight ? '#15422f' : '#2f7c46'} />
            <circle cx="350" cy="248" r="38" fill={isNight ? '#15422f' : '#439757'} />
            <circle cx="678" cy="222" r="68" fill={isNight ? '#15422f' : '#2f7c46'} />
          </svg>
        </div>
      </div>
    );
  }

  // 3. গোধূলি বিকেল — Warm golden sunset courtyard silhouette
  if (backgroundId === 'godhuli_bikel') {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden transition-colors duration-300"
        style={{
          background: isNight
            ? 'linear-gradient(180deg, #1b1414 0%, #2b1a16 100%)'
            : 'linear-gradient(180deg, #fbf3eb 0%, #f8dec5 100%)',
        }}
      >
        <div
          className="absolute inset-x-0 bottom-0 h-[56%]"
          style={{ ...maskStyle, opacity: isNight ? 0.36 : 0.32 }}
        >
          <svg
            viewBox="0 0 800 320"
            preserveAspectRatio="xMidYMax slice"
            className="h-full w-full"
            xmlns="http://www.w3.org/2000/svg"
          >
            <circle cx="400" cy="148" r="78" fill="#f4693c" opacity="0.55" />
            <rect x="90" y="120" width="350" height="150" fill="#b0431c" opacity="0.65" />
            <rect x="446" y="64" width="60" height="206" fill="#7c2d12" opacity="0.72" />
            <rect x="512" y="76" width="124" height="194" fill="#b0431c" opacity="0.65" />
            <circle cx="185" cy="236" r="52" fill="#9a3412" opacity="0.75" />
            <circle cx="655" cy="218" r="66" fill="#7c2d12" opacity="0.78" />
            <rect x="0" y="268" width="800" height="52" fill="#78350f" opacity="0.6" />
          </svg>
        </div>
      </div>
    );
  }

  // 4. ক্যাম্পাস রাত — Starry midnight sky & warm lit BUTEX facade
  if (backgroundId === 'campus_night') {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden transition-colors duration-300"
        style={{
          background: isNight
            ? 'linear-gradient(180deg, #0d1526 0%, #16233f 100%)'
            : 'linear-gradient(180deg, #edf4f9 0%, #dbe9f5 100%)',
        }}
      >
        <div
          className="absolute inset-x-0 bottom-0 h-[58%]"
          style={{ ...maskStyle, opacity: isNight ? 0.42 : 0.28 }}
        >
          <svg
            viewBox="0 0 800 320"
            preserveAspectRatio="xMidYMax slice"
            className="h-full w-full"
            xmlns="http://www.w3.org/2000/svg"
          >
            <circle cx="660" cy="58" r="22" fill="#fef08a" opacity="0.8" />
            <rect x="82" y="114" width="360" height="162" fill="#1e3a5f" />
            <rect x="448" y="54" width="62" height="222" fill="#0369a1" />
            <rect x="516" y="68" width="126" height="208" fill="#1e3a5f" />
            {/* Warm amber glowing classroom windows */}
            {[
              [106, 134], [156, 134], [248, 134], [344, 134], [542, 134],
              [130, 174], [210, 174], [308, 174], [582, 174],
              [112, 214], [268, 214], [364, 214], [548, 214],
            ].map(([x, y], i) => (
              <rect key={i} x={x} y={y} width="24" height="14" rx="2" fill="#ffd977" opacity="0.85" />
            ))}
            <rect x="0" y="274" width="800" height="46" fill="#0f172a" />
          </svg>
        </div>
      </div>
    );
  }

  // 5. বৃষ্টিভেজা সন্ধ্যা — Animated monsoon rain streaks + umbrella campus scene
  if (backgroundId === 'brishti_sondha') {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden transition-colors duration-300"
        style={{
          background: isNight
            ? 'linear-gradient(180deg, #0d172a 0%, #162742 100%)'
            : 'linear-gradient(180deg, #eff2f8 0%, #dfe6f2 100%)',
        }}
      >
        <RainStreaksCanvas isNight={isNight} />
        <div
          className="absolute inset-x-0 bottom-0 h-[44%]"
          style={{ ...maskStyle, opacity: isNight ? 0.38 : 0.3 }}
        >
          <svg
            viewBox="0 0 800 260"
            preserveAspectRatio="xMidYMax slice"
            className="h-full w-full"
            xmlns="http://www.w3.org/2000/svg"
          >
            {/* Red umbrella silhouette on rainy campus walkway */}
            <path d="M352 138 A54 42 0 0 1 460 138 Z" fill="#c8202f" />
            <line x1="406" y1="138" x2="406" y2="196" stroke={isNight ? '#cbd5e1' : '#334155'} strokeWidth="3" />
            <circle cx="394" cy="158" r="7" fill={isNight ? '#94a3b8' : '#334155'} />
            <rect x="386" y="168" width="16" height="48" rx="6" fill={isNight ? '#64748b' : '#475569'} />
            <circle cx="422" cy="162" r="6.5" fill={isNight ? '#94a3b8' : '#334155'} />
            <rect x="415" y="172" width="15" height="44" rx="6" fill={isNight ? '#64748b' : '#475569'} />
            <circle cx="148" cy="202" r="62" fill={isNight ? '#1e3a34' : '#52796f'} />
            <circle cx="672" cy="196" r="68" fill={isNight ? '#1e3a34' : '#52796f'} />
            <rect x="0" y="216" width="800" height="44" fill={isNight ? '#1e293b' : '#64748b'} />
          </svg>
        </div>
      </div>
    );
  }

  // 6. টেক্সটাইল ডুডল — Subtle low-opacity repeating SVG of yarn spools, fabric weave, teacup & books
  const strokeColor = isNight ? '#cbd5e1' : '#7c4a33';
  const accentColor = isNight ? '#f59e0b' : '#b8523b';

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden transition-colors duration-300"
      style={{ backgroundColor: paperColor }}
    >
      <svg className="h-full w-full" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <pattern id="sutotolaTextileDoodle" width="160" height="160" patternUnits="userSpaceOnUse">
            {/* Yarn Spool */}
            <g transform="translate(22 22) rotate(-10)" fill="none" stroke={strokeColor} strokeWidth="1.35" strokeLinecap="round">
              <rect x="4" y="0" width="24" height="4.5" rx="2" />
              <rect x="4" y="25.5" width="24" height="4.5" rx="2" />
              <rect x="7.5" y="4.5" width="17" height="21" />
              <path d="M8 9 L24 14 M8 14 L24 19 M24 9 L8 14 M24 14 L8 19" stroke={accentColor} strokeWidth="1" />
            </g>
            {/* Fabric Weave */}
            <g transform="translate(102 18) rotate(8)" fill="none" stroke={strokeColor} strokeWidth="1.3" strokeLinecap="round">
              <rect x="0" y="0" width="28" height="28" rx="4" strokeOpacity="0.65" />
              <path d="M7 2 V26 M14 2 V26 M21 2 V26" />
              <path d="M2 7 H26 M2 14 H26 M2 21 H26" stroke={accentColor} />
            </g>
            {/* Teacup */}
            <g transform="translate(98 102) rotate(-6)" fill="none" stroke={strokeColor} strokeWidth="1.35" strokeLinecap="round">
              <path d="M4 12 H26 V21 C26 26 22 29 15 29 C8 29 4 26 4 21 Z" />
              <path d="M26 15 H30 C32.5 15 33.5 17 33.5 19 C33.5 21.5 32 23 29.5 23 H26" />
              <path d="M2 31.5 H28" />
              <path d="M10 8 C9 5 12 4 11 1 M16 8 C15 5 18 4 17 1" stroke={accentColor} strokeWidth="1.1" />
            </g>
            {/* Open Book */}
            <g transform="translate(22 104) rotate(7)" fill="none" stroke={strokeColor} strokeWidth="1.35" strokeLinecap="round">
              <path d="M16 7 C12 4 5 4 2 6 V26 C5 24 12 24 16 27 C20 24 27 24 30 26 V6 C27 4 20 4 16 7 Z" />
              <path d="M16 7 V27" />
              <path d="M6 12 H12 M6 17 H12 M20 12 H26 M20 17 H26" stroke={accentColor} strokeWidth="1" />
            </g>
          </pattern>
        </defs>
        <rect
          width="100%"
          height="100%"
          fill="url(#sutotolaTextileDoodle)"
          opacity={isNight ? 0.1 : 0.12}
        />
      </svg>
    </div>
  );
});
