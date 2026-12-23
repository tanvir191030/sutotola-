'use client';

import React from 'react';
import { useTheme, type LightMode } from '@/components/providers/ThemeProvider';

interface ButexCampusSceneProps {
  /** Override active lighting mode when rendering inside preview thumbnails or chat themes */
  forcedLight?: LightMode;
  /** Subtle dimming/blur when floating a modal or desktop chat card above */
  dimmed?: boolean;
}

interface Palette {
  skyTop: string;
  skyMid: string;
  skyBot: string;
  cloud: string;
  sunOrMoon: string;
  concrete: string;
  concreteShade: string;
  concreteDeep: string;
  concreteBright: string;
  corridorWall: string;
  windowRecess: string;
  glassTop: string;
  glassMid: string;
  glassBot: string;
  glassShine: string;
  butexSignBg: string;
  butexText: string;
  pilotiDark: string;
  treeBack: string;
  treeMid: string;
  treeFront: string;
  treeTrunk: string;
  fieldTop: string;
  fieldBot: string;
  fieldPatch: string;
  road: string;
  roadStripe: string;
  curb: string;
  person: string;
}

const PALETTES: Record<LightMode, Palette> = {
  day: {
    skyTop: '#b7dce8',
    skyMid: '#cfe6ec',
    skyBot: '#eaf5f6',
    cloud: '#ffffff',
    sunOrMoon: '#ffd25e',
    concrete: '#f2f0e8',
    concreteShade: '#d5d1c5',
    concreteDeep: '#a9a496',
    concreteBright: '#ffffff',
    corridorWall: '#e6dec8',
    windowRecess: '#3c4549',
    glassTop: '#8cc9ea',
    glassMid: '#4c9ad0',
    glassBot: '#246699',
    glassShine: '#e0f4ff',
    butexSignBg: '#ffffff',
    butexText: '#154b9e',
    pilotiDark: '#3b4042',
    treeBack: '#174829',
    treeMid: '#246638',
    treeFront: '#38844a',
    treeTrunk: '#5c493a',
    fieldTop: '#6b9445',
    fieldBot: '#879d4b',
    fieldPatch: '#a79f56',
    road: '#464e57',
    roadStripe: '#cbd5e1',
    curb: '#e5e7eb',
    person: '#1f2937',
  },
  evening: {
    skyTop: '#df9d7e',
    skyMid: '#f4c6a4',
    skyBot: '#fde4c8',
    cloud: '#fff1e2',
    sunOrMoon: '#f4693c',
    concrete: '#f5e1cc',
    concreteShade: '#d4b79e',
    concreteDeep: '#9e826d',
    concreteBright: '#fff4e8',
    corridorWall: '#e3c7a7',
    windowRecess: '#4c3f46',
    glassTop: '#7ea3c2',
    glassMid: '#41739c',
    glassBot: '#214568',
    glassShine: '#fde0be',
    butexSignBg: '#fff8ef',
    butexText: '#184284',
    pilotiDark: '#3a2f34',
    treeBack: '#1b3f2b',
    treeMid: '#29593a',
    treeFront: '#3f7348',
    treeTrunk: '#523e33',
    fieldTop: '#627c3d',
    fieldBot: '#7d8143',
    fieldPatch: '#b19152',
    road: '#49434d',
    roadStripe: '#d6ccc2',
    curb: '#e7d8c9',
    person: '#2b2126',
  },
  night: {
    skyTop: '#0d1527',
    skyMid: '#16223b',
    skyBot: '#223354',
    cloud: '#263656',
    sunOrMoon: '#f4f0dc',
    concrete: '#c6cfde',
    concreteShade: '#9aa6bc',
    concreteDeep: '#6c7890',
    concreteBright: '#e2e8f3',
    corridorWall: '#7f899c',
    windowRecess: '#182134',
    glassTop: '#3e84b8',
    glassMid: '#1f5a8c',
    glassBot: '#0f3356',
    glassShine: '#7dd3fc',
    butexSignBg: '#eef4fc',
    butexText: '#1649a6',
    pilotiDark: '#121929',
    treeBack: '#0d2621',
    treeMid: '#14382f',
    treeFront: '#1d4d40',
    treeTrunk: '#2a2628',
    fieldTop: '#1b342a',
    fieldBot: '#213a2e',
    fieldPatch: '#2b4536',
    road: '#212736',
    roadStripe: '#64748b',
    curb: '#475569',
    person: '#0b1020',
  },
};

const NIGHT_STARS = [
  { cx: 112, cy: 58, r: 1.5, dur: '3.6s', delay: '0.2s' },
  { cx: 240, cy: 102, r: 1.2, dur: '4.8s', delay: '1.1s' },
  { cx: 368, cy: 48, r: 1.7, dur: '4.1s', delay: '0.5s' },
  { cx: 492, cy: 118, r: 1.3, dur: '5.1s', delay: '1.8s' },
  { cx: 615, cy: 54, r: 1.6, dur: '3.8s', delay: '0.7s' },
  { cx: 742, cy: 96, r: 1.2, dur: '4.5s', delay: '2.2s' },
  { cx: 868, cy: 44, r: 1.8, dur: '3.4s', delay: '0.3s' },
  { cx: 992, cy: 112, r: 1.2, dur: '4.9s', delay: '1.4s' },
  { cx: 1124, cy: 62, r: 1.5, dur: '4.2s', delay: '2.0s' },
  { cx: 1265, cy: 94, r: 1.4, dur: '3.9s', delay: '0.8s' },
  { cx: 1352, cy: 46, r: 1.6, dur: '4.6s', delay: '1.6s' },
  { cx: 562, cy: 162, r: 1.1, dur: '5.2s', delay: '0.9s' },
  { cx: 794, cy: 148, r: 1.3, dur: '4.0s', delay: '2.5s' },
  { cx: 1054, cy: 156, r: 1.1, dur: '4.4s', delay: '1.2s' },
];

// Subtle warm classroom/lab glow slots inside the louver grid at night
const LIT_SLOTS: Array<{ x: number; y: number; w: number; h: number }> = [
  { x: 244, y: 314, w: 30, h: 20 },
  { x: 356, y: 314, w: 28, h: 20 },
  { x: 678, y: 314, w: 32, h: 20 },
  { x: 1106, y: 314, w: 28, h: 20 },
  { x: 298, y: 354, w: 32, h: 20 },
  { x: 416, y: 354, w: 26, h: 20 },
  { x: 512, y: 362, w: 46, h: 12 },
  { x: 742, y: 354, w: 28, h: 20 },
  { x: 1152, y: 354, w: 26, h: 20 },
  { x: 224, y: 394, w: 28, h: 20 },
  { x: 382, y: 394, w: 30, h: 20 },
  { x: 576, y: 402, w: 46, h: 12 },
  { x: 694, y: 394, w: 30, h: 20 },
  { x: 814, y: 394, w: 28, h: 20 },
  { x: 1118, y: 394, w: 30, h: 20 },
  { x: 274, y: 434, w: 32, h: 20 },
  { x: 726, y: 434, w: 30, h: 20 },
  { x: 1146, y: 434, w: 28, h: 20 },
  { x: 334, y: 474, w: 28, h: 20 },
  { x: 512, y: 482, w: 46, h: 12 },
  { x: 778, y: 474, w: 30, h: 20 },
  { x: 1102, y: 474, w: 26, h: 20 },
  { x: 256, y: 514, w: 28, h: 20 },
  { x: 668, y: 514, w: 28, h: 20 },
];

const FLOATING_PETALS = [
  { x: 340, y: 510, dur: '8.5s', delay: '0s' },
  { x: 620, y: 530, dur: '9.8s', delay: '2.1s' },
  { x: 1120, y: 480, dur: '7.9s', delay: '1.2s' },
  { x: 1210, y: 520, dur: '10.4s', delay: '3.6s' },
  { x: 445, y: 545, dur: '9.1s', delay: '4.5s' },
];

/** Authentic Bangladeshi Cycle-Rickshaw (faces right; wrap in scale(-1,1) for left) */
function DhakaRickshaw({
  hoodColor,
  trimColor,
  isNight,
}: {
  hoodColor: string;
  trimColor: string;
  isNight: boolean;
}) {
  return (
    <g className="animate-vehicle-bounce">
      {/* Ground contact shadow */}
      <ellipse cx="38" cy="36" rx="34" ry="3.2" fill="#000000" opacity="0.26" />

      {/* Warm little night headlight beam */}
      {isNight && (
        <polygon points="73,22 118,16 118,34 73,27" fill="#fef08a" opacity="0.28" />
      )}

      {/* Back Wheels */}
      <circle cx="16" cy="27" r="9" fill="none" stroke="#1e293b" strokeWidth="2.4" />
      <circle cx="16" cy="27" r="6.5" fill="none" stroke="#94a3b8" strokeWidth="0.9" strokeDasharray="2 2" />
      <circle cx="16" cy="27" r="2" fill="#cbd5e1" />

      {/* Front Wheel */}
      <circle cx="64" cy="28" r="8" fill="none" stroke="#1e293b" strokeWidth="2.2" />
      <circle cx="64" cy="28" r="5.5" fill="none" stroke="#94a3b8" strokeWidth="0.9" strokeDasharray="2 2" />
      <circle cx="64" cy="28" r="1.8" fill="#cbd5e1" />

      {/* Frame & Footboard */}
      <path
        d="M16 27 H48 L60 15 M48 27 L55 15 M60 15 L64 28 M56 12 H63"
        fill="none"
        stroke="#0f172a"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Classic Passenger Seat Box with Painted Back Panel */}
      <path d="M5 17 H34 L38 26 H9 Z" fill="#1e293b" />
      <rect x="6" y="18" width="12" height="7" rx="1" fill={trimColor} />
      <circle cx="12" cy="21.5" r="2" fill="#fef08a" />

      {/* Seated Passenger Silhouette */}
      <circle cx="24" cy="12" r="3.4" fill="#334155" />
      <path d="M20 16 C22 15 27 15 29 18 L31 23 H21 Z" fill="#475569" />

      {/* Iconic Curved Bangladeshi Rickshaw Hood */}
      <path
        d="M4 18 C3 4 14 0 28 1 L35 6 L32 17 Z"
        fill={hoodColor}
        stroke={trimColor}
        strokeWidth="1.6"
      />
      {/* Hood Rib Curves */}
      <path
        d="M13 2 C14 9 13 14 11 18 M22 2 C23 9 23 13 21 17"
        fill="none"
        stroke={trimColor}
        strokeWidth="1"
        opacity="0.75"
      />

      {/* Rickshaw Puller Pedaling */}
      <circle cx="51" cy="7.5" r="3.5" fill="#1e293b" />
      {/* Classic gamcha/collar accent */}
      <path d="M47 11 L54 11 L57 18 L51 20 L46 18 Z" fill="#e2e8f0" />
      <path d="M52 13 L59 14" stroke="#1e293b" strokeWidth="2.1" strokeLinecap="round" />
      <path d="M49 19 L52 26 M52 19 L46 25" stroke="#0f172a" strokeWidth="2.2" strokeLinecap="round" />

      {/* Headlight & Taillight dots */}
      <circle cx="67" cy="18" r="1.8" fill={isNight ? '#fef08a' : '#e2e8f0'} />
      <circle cx="5" cy="22" r="1.5" fill="#ef4444" opacity={isNight ? 0.95 : 0.6} />
    </g>
  );
}

/** Student riding a Campus Bicycle (faces right) */
function CampusBicycle({ frameColor, isNight }: { frameColor: string; isNight: boolean }) {
  return (
    <g className="animate-vehicle-bounce">
      <ellipse cx="26" cy="34" rx="22" ry="2.6" fill="#000000" opacity="0.24" />
      {isNight && (
        <polygon points="44,18 80,14 80,29 44,23" fill="#e0f2fe" opacity="0.24" />
      )}

      {/* Rear & Front Wheels */}
      <circle cx="12" cy="26" r="8" fill="none" stroke="#1e293b" strokeWidth="2.1" />
      <circle cx="12" cy="26" r="5.5" fill="none" stroke="#94a3b8" strokeWidth="0.8" strokeDasharray="2 2" />
      <circle cx="40" cy="26" r="8" fill="none" stroke="#1e293b" strokeWidth="2.1" />
      <circle cx="40" cy="26" r="5.5" fill="none" stroke="#94a3b8" strokeWidth="0.8" strokeDasharray="2 2" />

      {/* Diamond Frame */}
      <path
        d="M12 26 L23 16 L36 16 L25 26 Z M36 16 L40 26 M23 16 L21 13 M35 13 L39 14"
        fill="none"
        stroke={frameColor}
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Student Rider with Backpack */}
      <circle cx="28" cy="5.5" r="3.4" fill="#1e293b" />
      {/* Backpack */}
      <rect x="16" y="9" width="6" height="8" rx="2" fill="#d97706" transform="rotate(-18 19 13)" />
      {/* Torso & Arms */}
      <path d="M21 15 L28 9 L35 13.5" fill="none" stroke="#38bdf8" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
      {/* Legs */}
      <path d="M22 16 L26 24 L23 27 M23 16 L20 22" fill="none" stroke="#0f172a" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />

      {/* Front LED */}
      <circle cx="41" cy="17" r="1.5" fill={isNight ? '#f8fafc' : '#cbd5e1'} />
    </g>
  );
}

/** Iconic BUTEX "তন্তু" Campus Bus (faces right; set mirrored=true inside RTL scale(-1,1) wrapper) */
function ButexTontuBus({ isNight, mirrored = false }: { isNight: boolean; mirrored?: boolean }) {
  return (
    <g className="animate-vehicle-bounce">
      {/* Ground shadow */}
      <ellipse cx="88" cy="56" rx="84" ry="4.5" fill="#000000" opacity="0.32" />

      {/* Warm Headlight Beam on Road in Night Mode */}
      {isNight && (
        <polygon points="170,38 265,24 265,58 170,48" fill="#fef08a" opacity="0.28" />
      )}

      {/* Roof AC / Luggage Vent */}
      <rect x="34" y="2" width="44" height="4" rx="2" fill="#cbd5e1" />
      <rect x="106" y="3" width="26" height="3" rx="1.5" fill="#cbd5e1" />

      {/* Main White & Royal-Blue BUTEX University Bus Body */}
      <path
        d="M8 10 C8 6 12 5 18 5 H156 C164 5 169 10 171 19 L172 44 C172 47 169 49 165 49 H10 C6 49 5 46 5 42 Z"
        fill={isNight ? '#e6eef8' : '#ffffff'}
        stroke="#1e3a8a"
        strokeWidth="1.5"
      />

      {/* Signature Royal-Blue Lower Skirt & Terracotta/Gold Textile Stripe */}
      <path
        d="M5 33 H172 V44 C172 47 169 49 165 49 H10 C6 49 5 46 5 42 Z"
        fill="#154b9e"
      />
      <rect x="6" y="30" width="166" height="3.5" fill="#d9532f" />
      <rect x="6" y="33.5" width="166" height="1.5" fill="#f59e0b" />

      {/* Passenger Windows Row (Warmly Lit Inside at Night!) */}
      {[14, 38, 62, 86, 110].map((wx, idx) => (
        <g key={idx}>
          <rect
            x={wx}
            y="11"
            width="20"
            height="14"
            rx="2"
            fill={isNight ? '#fde68a' : '#1e3a5f'}
            opacity={isNight ? 0.85 : 0.88}
          />
          {/* Window sheen */}
          <path
            d={`M${wx + 2} 13 L${wx + 9} 13 L${wx + 4} 23 L${wx + 2} 23 Z`}
            fill="#ffffff"
            opacity={isNight ? 0.16 : 0.22}
          />
        </g>
      ))}

      {/* Front Curved Windshield + Driver Cabin */}
      <path
        d="M136 11 H162 C166 11 168 15 169 24 H136 Z"
        fill={isNight ? '#93c5fd' : '#0c4a6e'}
        opacity="0.9"
      />
      {/* Side Mirror */}
      <path d="M167 16 L174 16 V22" fill="none" stroke="#0f172a" strokeWidth="1.6" strokeLinecap="round" />

      {/* Iconic "তন্তু • BUTEX" Side Branding on the Bus (always reads left-to-right!) */}
      <text
        x="88"
        y="43.5"
        textAnchor="middle"
        fill="#ffffff"
        fontSize="8.8"
        fontWeight="700"
        letterSpacing="0.3"
        transform={mirrored ? 'translate(176 0) scale(-1 1)' : undefined}
        style={{ fontFamily: 'var(--font-hind-siliguri), var(--font-poppins), sans-serif' }}
      >
        তন্তু • BUTEX
      </text>

      {/* Bumpers & Lights */}
      <rect x="167" y="42" width="7" height="5" rx="1.5" fill="#0f172a" />
      <rect x="3" y="42" width="5" height="5" rx="1" fill="#0f172a" />
      <circle cx="170" cy="39" r="2.6" fill={isNight ? '#fef08a' : '#fde047'} />
      <rect x="5" y="36" width="3" height="5" rx="1" fill="#ef4444" />

      {/* Wheel Arches + Twin Tires with Silver Rims */}
      {[36, 138].map((cx) => (
        <g key={cx}>
          <path d={`M${cx - 12} 49 A12 12 0 0 1 ${cx + 12} 49`} fill="#0f172a" />
          <circle cx={cx} cy="48" r="9.5" fill="#111827" stroke="#334155" strokeWidth="1.5" />
          <circle cx={cx} cy="48" r="4.8" fill="#cbd5e1" />
          <circle cx={cx} cy="48" r="1.8" fill="#475569" />
        </g>
      ))}
    </g>
  );
}

/**
 * Photo-Faithful Architectural Illustration of the Iconic BUTEX Academic Building
 * (Tejgaon, Dhaka), Green Campus Field, and Animated Front Campus Road Traffic
 * (Rickshaws, Student Bicycle & Periodic BUTEX "তন্তু" Bus).
 */
export function ButexCampusScene({ forcedLight, dimmed = false }: ButexCampusSceneProps) {
  const { light } = useTheme();
  const mode = forcedLight ?? light;
  const p = PALETTES[mode];
  const isNight = mode === 'night';
  const isEvening = mode === 'evening';

  // 7 floors across Left Wing (Bay 1), Center Open Corridor (Bay 2), and Mid-Right Wing (Bay 3)
  const mainFloors = Array.from({ length: 7 }, (_, i) => 298 + i * 40);
  // 8 floors on the taller right tower below the white BUTEX signage block
  const rightTowerFloors = Array.from({ length: 8 }, (_, i) => 286 + i * 40);

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none fixed inset-0 z-0 overflow-hidden select-none transition-[filter] duration-500 ${
        dimmed ? 'brightness-90 dark:brightness-75' : ''
      }`}
      style={{
        background: `linear-gradient(180deg, ${p.skyTop} 0%, ${p.skyMid} 52%, ${p.skyBot} 100%)`,
      }}
    >
      {/* Upper Sky Layer: Stars/Moon or Sun, Drifting Clouds & Birds */}
      <svg
        viewBox="0 0 1440 420"
        preserveAspectRatio="xMidYMin slice"
        className="absolute inset-x-0 top-0 h-[56dvh] w-full"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <radialGradient id={`skySunGlow-${mode}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={p.sunOrMoon} stopOpacity="0.52" />
            <stop offset="60%" stopColor={p.sunOrMoon} stopOpacity="0.14" />
            <stop offset="100%" stopColor={p.sunOrMoon} stopOpacity="0" />
          </radialGradient>
        </defs>

        {isNight ? (
          <g>
            {NIGHT_STARS.map((s, idx) => (
              <circle
                key={idx}
                cx={s.cx}
                cy={s.cy}
                r={s.r}
                fill="#f8fafc"
                className="animate-star"
                style={{ '--dur': s.dur, '--delay': s.delay } as React.CSSProperties}
              />
            ))}
            <g transform="translate(1070 108)">
              <circle cx="0" cy="0" r="56" fill={`url(#skySunGlow-${mode})`} />
              <path
                d="M12 -22 A24 24 0 1 0 24 12 A18 18 0 1 1 12 -22 Z"
                fill={p.sunOrMoon}
              />
            </g>
          </g>
        ) : (
          <g transform={isEvening ? 'translate(760 278)' : 'translate(1090 108)'}>
            <circle cx="0" cy="0" r={isEvening ? 132 : 84} fill={`url(#skySunGlow-${mode})`} />
            <circle cx="0" cy="0" r={isEvening ? 42 : 30} fill={p.sunOrMoon} opacity="0.92" />
          </g>
        )}

        {/* Soft Editorial Drifting Clouds */}
        <g opacity={isNight ? 0.34 : 0.72}>
          <g
            className="animate-cloud"
            style={{ '--dur': '30s', '--delay': '0s' } as React.CSSProperties}
          >
            <path
              d="M140 165 H285 C298 165 304 156 298 147 C292 138 280 136 272 141 C266 124 242 118 226 128 C212 116 184 120 178 139 C160 138 143 148 140 165 Z"
              fill={p.cloud}
            />
          </g>
          <g
            className="animate-cloud"
            style={{ '--dur': '36s', '--delay': '-12s' } as React.CSSProperties}
          >
            <path
              d="M575 118 H700 C712 118 718 110 713 102 C708 94 696 92 688 97 C682 82 660 78 646 88 C632 77 608 82 602 98 C588 97 576 105 575 118 Z"
              fill={p.cloud}
            />
          </g>
          <g
            className="animate-cloud"
            style={{ '--dur': '32s', '--delay': '-7s' } as React.CSSProperties}
          >
            <path
              d="M1120 156 H1265 C1278 156 1284 148 1278 140 C1272 131 1260 130 1252 135 C1246 120 1224 114 1208 124 C1194 112 1168 118 1162 135 C1144 134 1124 143 1120 156 Z"
              fill={p.cloud}
            />
          </g>
        </g>

        {/* Gliding Campus Birds */}
        <g
          fill="none"
          stroke={isNight ? '#64748b' : '#475569'}
          strokeWidth="1.7"
          strokeLinecap="round"
        >
          <g
            className="animate-bird"
            style={{ '--dur': '34s', '--delay': '-4s' } as React.CSSProperties}
          >
            <path d="M0 152 Q6 146 12 152 Q18 146 24 152" />
            <path d="M36 164 Q41 159 46 164 Q51 159 56 164" />
          </g>
          <g
            className="animate-bird"
            style={{ '--dur': '44s', '--delay': '-19s' } as React.CSSProperties}
          >
            <path d="M0 198 Q5 193 10 198 Q15 193 20 198" />
          </g>
        </g>
      </svg>

      {/*
        Bottom-Anchored Architectural BUTEX Campus SVG
        - `xMidYMax meet` + `overflow-visible` guarantees the ENTIRE BUTEX Academic Building
          (left pilotis -> center open balconies -> blue glass shaft -> BUTEX signboard)
          is NEVER cropped on mobile OR desktop, while the grass field & road extend seamlessly edge-to-edge!
      */}
      <svg
        viewBox="160 155 1120 665"
        preserveAspectRatio="xMidYMax meet"
        className="absolute inset-x-0 bottom-0 w-full overflow-visible"
        style={{ height: 'min(64dvh, 72vw)', minHeight: '240px', maxHeight: '640px' }}
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id={`glassGrad-${mode}`} x1="0" y1="0" x2="0.8" y2="1">
            <stop offset="0%" stopColor={p.glassTop} />
            <stop offset="50%" stopColor={p.glassMid} />
            <stop offset="100%" stopColor={p.glassBot} />
          </linearGradient>

          <linearGradient id={`fieldGrad-${mode}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={p.fieldTop} />
            <stop offset="100%" stopColor={p.fieldBot} />
          </linearGradient>

          <radialGradient id="lampWarmCone" cx="50%" cy="8%" r="75%">
            <stop offset="0%" stopColor="#fde047" stopOpacity="0.46" />
            <stop offset="48%" stopColor="#f59e0b" stopOpacity="0.15" />
            <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
          </radialGradient>

          <radialGradient id="signFloodGlow" cx="50%" cy="55%" r="65%">
            <stop offset="0%" stopColor="#fef9c3" stopOpacity="0.34" />
            <stop offset="100%" stopColor="#fef9c3" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Distant Horizon Foliage Stretching Seamlessly Across Wide Screens */}
        <g fill={p.treeBack} opacity="0.52">
          <circle cx="-140" cy="624" r="92" />
          <circle cx="10" cy="612" r="98" />
          <circle cx="145" cy="605" r="88" />
          <circle cx="1310" cy="596" r="98" />
          <circle cx="1455" cy="608" r="94" />
          <circle cx="1610" cy="622" r="92" />
        </g>

        {/* ================================================================= */}
        {/* 1. PHOTO-FAITHFUL ICONIC BUTEX ACADEMIC BUILDING                  */}
        {/* ================================================================= */}
        <g id="butex-academic-building">
          {/* --- GROUND-FLOOR OPEN PILOTIS & ENTRANCE UNDERCROFT (y = 582..662) --- */}
          <rect x="206" y="580" width="682" height="82" fill={p.pilotiDark} />
          {/* Iconic Far-Left Tall White Piloti Columns (Clearly Visible in Real Photo!) */}
          <rect x="216" y="580" width="18" height="82" fill={p.concreteBright} />
          <rect x="234" y="580" width="5" height="82" fill={p.concreteShade} />
          {[326, 446, 514, 622, 728, 842].map((cx) => (
            <g key={cx}>
              <rect x={cx} y="580" width="13" height="82" fill={p.concrete} />
              <rect x={cx + 13} y="580" width="4" height="82" fill={p.concreteDeep} opacity="0.5" />
            </g>
          ))}
          {/* Main Entrance Overhang Canopy (Under Bay 3) */}
          <rect x="628" y="582" width="256" height="10" fill={p.concreteBright} />
          <rect x="656" y="608" width="142" height="52" fill={p.windowRecess} opacity="0.72" />

          {/* --- MAIN LEFT + CENTER + MID-RIGHT SHELL (x = 200..888, y = 286..584) --- */}
          <rect
            x="200"
            y="286"
            width="688"
            height="298"
            fill={p.concrete}
            stroke={p.concreteDeep}
            strokeWidth="1.2"
          />
          {/* Crisp Top Parapet Roof Slab */}
          <rect x="196" y="280" width="696" height="9" fill={p.concreteBright} />
          <rect x="200" y="289" width="688" height="3" fill={p.concreteDeep} opacity="0.45" />

          {/* --- SECTION 2 BACKGROUND: ICONIC RECESSED OPEN CORRIDOR ATRIUM (x = 498..636) --- */}
          <rect x="498" y="289" width="138" height="295" fill={p.corridorWall} />

          {/* --- 7 FLOORS ACROSS BAY 1 (LOUVERS), BAY 2 (OPEN CORRIDOR), BAY 3 (LOUVERS) --- */}
          {mainFloors.map((fy, floorIdx) => (
            <g key={floorIdx}>
              {/* === BAY 1: FAR-LEFT DENSE VERTICAL CONCRETE LOUVER GRID (x = 214..484) === */}
              <rect x="214" y={fy} width="270" height="31" fill={p.windowRecess} />
              {/* Recessed horizontal window transom bar */}
              <rect x="214" y={fy + 16} width="270" height="2" fill={p.concreteShade} opacity="0.42" />
              {/* Rhythmic Vertical Concrete Brise-Soleil Fins (10 bays across 270px!) */}
              {Array.from({ length: 10 }).map((_, col) => {
                const fx = 224 + col * 26;
                return (
                  <g key={`b1-${col}`}>
                    <rect x={fx} y={fy - 1} width="5.5" height="33" fill={p.concreteBright} />
                    <rect x={fx + 5.5} y={fy} width="2.5" height="31" fill={p.concreteDeep} opacity="0.55" />
                  </g>
                );
              })}
              {/* Crisp Floor Slab Projection + Drop Shadow */}
              <rect x="212" y={fy + 31} width="274" height="6" fill={p.concreteBright} />
              <rect x="212" y={fy + 37} width="274" height="2.5" fill={p.concreteDeep} opacity="0.4" />

              {/* === BAY 2: ICONIC CENTER OPEN HORIZONTAL CORRIDOR BALCONIES (x = 498..636) === */}
              {/* Deep shadowed open ceiling cavity */}
              <rect x="502" y={fy + 1} width="130" height="17" fill="#1b1e23" opacity={isNight ? 0.72 : 0.62} />
              {/* Warm sunlit lower parapet/railing wall */}
              <rect x="502" y={fy + 18} width="130" height="13" fill={p.corridorWall} />
              {/* Crisp horizontal balcony ledge */}
              <rect x="498" y={fy + 31} width="138" height="6.5" fill={p.concreteBright} />
              <rect x="498" y={fy + 37.5} width="138" height="2.5" fill={p.concreteDeep} opacity="0.45" />

              {/* === BAY 3: MIDDLE-RIGHT DENSE VERTICAL CONCRETE LOUVER GRID (x = 650..874) === */}
              <rect x="650" y={fy} width="224" height="31" fill={p.windowRecess} />
              <rect x="650" y={fy + 16} width="224" height="2" fill={p.concreteShade} opacity="0.42" />
              {Array.from({ length: 8 }).map((_, col) => {
                const fx = 661 + col * 26.5;
                return (
                  <g key={`b3-${col}`}>
                    <rect x={fx} y={fy - 1} width="5.5" height="33" fill={p.concreteBright} />
                    <rect x={fx + 5.5} y={fy} width="2.5" height="31" fill={p.concreteDeep} opacity="0.55" />
                  </g>
                );
              })}
              <rect x="648" y={fy + 31} width="228" height="6" fill={p.concreteBright} />
              <rect x="648" y={fy + 37} width="228" height="2.5" fill={p.concreteDeep} opacity="0.4" />
            </g>
          ))}

          {/* Structural Vertical Piers Framing Sections 1, 2 & 3 */}
          <rect x="200" y="286" width="14" height="298" fill={p.concreteBright} />
          <rect x="484" y="286" width="16" height="298" fill={p.concreteBright} />
          {/* Signature Single Central Column Dividing the Open Corridor Bay */}
          <rect x="564" y="289" width="8" height="295" fill={p.concreteBright} />
          <rect x="634" y="286" width="16" height="298" fill={p.concreteBright} />
          <rect x="874" y="286" width="14" height="298" fill={p.concreteBright} />

          {/* Underside Cantilever Soffit Beam Above Pilotis */}
          <rect x="198" y="578" width="690" height="8" fill={p.concreteBright} />

          {/* --- SECTION 4A: RECESSED STEPPED STAIRWELL BAY (x = 888..934, y = 204..662) --- */}
          <rect x="888" y="204" width="46" height="458" fill={p.concreteShade} />
          {Array.from({ length: 11 }).map((_, i) => (
            <g key={`st-${i}`}>
              <rect x="896" y={218 + i * 38} width="28" height="22" fill={p.windowRecess} />
              <rect x="894" y={240 + i * 38} width="32" height="5" fill={p.concreteBright} />
            </g>
          ))}
          <rect x="886" y="198" width="48" height="8" fill={p.concreteBright} />

          {/* --- SECTION 4B & 4C: TALL BLUE GLASS CURTAIN WALL + SOLID WHITE CORE PIER --- */}
          {/* Elevated Tower Frame (x = 934..1076, y = 186..662) */}
          <rect x="934" y="186" width="142" height="476" fill={p.concreteBright} />
          {/* Slight top parapet overhang */}
          <rect x="930" y="182" width="148" height="7" fill={p.concreteBright} />

          {/* Signature Full-Height Reflective Sky-Blue Curtain-Wall Glass Shaft (x = 942..1022) */}
          <rect
            x="942"
            y="196"
            width="80"
            height="464"
            fill={`url(#glassGrad-${mode})`}
          />
          {/* Crisp Diagonal Sky Reflection Sheen Bands on the Blue Glass */}
          <polygon
            points="942,272 1022,214 1022,258 942,316"
            fill={p.glassShine}
            opacity={isNight ? 0.16 : 0.34}
          />
          <polygon
            points="942,438 1022,380 1022,408 942,466"
            fill={p.glassShine}
            opacity={isNight ? 0.12 : 0.24}
          />
          {/* Curtain-Wall Aluminum Panel Grid */}
          <path
            d="M968 196 V660 M995 196 V660 M942 236 H1022 M942 276 H1022 M942 316 H1022 M942 356 H1022 M942 396 H1022 M942 436 H1022 M942 476 H1022 M942 516 H1022 M942 556 H1022 M942 596 H1022"
            stroke={p.glassShine}
            strokeWidth="1.1"
            strokeOpacity={isNight ? 0.26 : 0.5}
          />

          {/* Solid Bright White Concrete Core Wall Right of the Blue Glass (x = 1022..1076) */}
          <rect x="1022" y="188" width="54" height="474" fill={p.concreteBright} />
          <line x1="1022" y1="188" x2="1022" y2="662" stroke={p.concreteDeep} strokeWidth="1.4" opacity="0.5" />
          <line x1="1076" y1="188" x2="1076" y2="662" stroke={p.concreteDeep} strokeWidth="1.6" opacity="0.55" />

          {/* --- SECTION 4D: RIGHT TOWER WING WITH PROTRUDING WHITE "BUTEX" SIGNBOARD --- */}
          <rect
            x="1076"
            y="196"
            width="158"
            height="466"
            fill={p.concrete}
            stroke={p.concreteDeep}
            strokeWidth="1.2"
          />
          {/* Projecting Left & Right Vertical Concrete Wing Cheek Walls */}
          <rect x="1076" y="192" width="14" height="470" fill={p.concreteBright} />
          <rect x="1220" y="192" width="14" height="470" fill={p.concreteBright} />

          {/* Soft Uplight Glow Behind BUTEX Signboard in Night Mode */}
          {isNight && (
            <ellipse cx="1155" cy="236" rx="84" ry="52" fill="url(#signFloodGlow)" />
          )}

          {/* Iconic Protruding Solid White Fascia Block Carrying Bold Blue "BUTEX" Letters */}
          <rect
            x="1095"
            y="196"
            width="120"
            height="72"
            fill={p.butexSignBg}
            stroke={p.concreteShade}
            strokeWidth="1.4"
          />
          {/* Subtle bottom shadow lip under protruding sign box */}
          <rect x="1095" y="268" width="120" height="5" fill={p.concreteDeep} opacity="0.55" />
          <text
            x="1155"
            y="241"
            textAnchor="middle"
            fill={p.butexText}
            fontSize="26"
            fontWeight="800"
            letterSpacing="1.6"
            style={{ fontFamily: 'var(--font-poppins), system-ui, sans-serif' }}
          >
            BUTEX
          </text>

          {/* 8 Floors of Matching Concrete Louver Windows Below the BUTEX Sign */}
          {rightTowerFloors.map((fy, floorIdx) => (
            <g key={`rw-${floorIdx}`}>
              <rect x="1092" y={fy} width="126" height="30" fill={p.windowRecess} />
              <rect x="1092" y={fy + 15} width="126" height="1.8" fill={p.concreteShade} opacity="0.42" />
              {Array.from({ length: 5 }).map((_, col) => {
                const fx = 1102 + col * 24;
                return (
                  <g key={`rl-${col}`}>
                    <rect x={fx} y={fy - 1} width="5.5" height="32" fill={p.concreteBright} />
                    <rect x={fx + 5.5} y={fy} width="2.2" height="30" fill={p.concreteDeep} opacity="0.52" />
                  </g>
                );
              })}
              <rect x="1090" y={fy + 30} width="130" height="6" fill={p.concreteBright} />
              <rect x="1090" y={fy + 36} width="130" height="2.2" fill={p.concreteDeep} opacity="0.4" />
            </g>
          ))}

          {/* Warm Amber Glowing Windows Across Classrooms & Corridors in Night Mode */}
          {isNight && (
            <g>
              {LIT_SLOTS.map((win, idx) => (
                <rect
                  key={idx}
                  x={win.x}
                  y={win.y}
                  width={win.w}
                  height={win.h}
                  rx="1"
                  fill="#ffd875"
                  opacity="0.72"
                />
              ))}
              {/* Subtle warm interior glow through elevator shaft landings */}
              <rect x="948" y="322" width="68" height="24" fill="#ffe7a8" opacity="0.2" />
              <rect x="948" y="442" width="68" height="24" fill="#ffe7a8" opacity="0.18" />
            </g>
          )}
        </g>

        {/* ================================================================= */}
        {/* 2. SEAMLESS GREEN CAMPUS FIELD & ICONIC FOREGROUND TREES          */}
        {/* ================================================================= */}
        <g id="butex-field-and-trees">
          {/* Seamless Full-Width Campus Field (Extends Beyond ViewBox via overflow-visible) */}
          <rect x="-1200" y="656" width="3840" height="86" fill={`url(#fieldGrad-${mode})`} />
          <ellipse cx="720" cy="698" rx="640" ry="30" fill={p.fieldPatch} opacity="0.42" />

          {/* Leafy Courtyard Tree Cluster 1 (Front-Left of Wing 1 — Keeps Far-Left Piloti Visible!) */}
          <g className="animate-leaf" style={{ '--dur': '7.4s', '--delay': '0s' } as React.CSSProperties}>
            <path
              d="M362 666 V584 M362 612 L338 590 M362 608 L386 588"
              stroke={p.treeTrunk}
              strokeWidth="8"
              strokeLinecap="round"
            />
            <circle cx="318" cy="576" r="46" fill={p.treeBack} />
            <circle cx="404" cy="576" r="48" fill={p.treeBack} />
            <circle cx="362" cy="544" r="56" fill={p.treeMid} />
            <circle cx="340" cy="564" r="36" fill={p.treeFront} />
            <circle cx="386" cy="562" r="34" fill={p.treeFront} />
          </g>

          {/* Leafy Courtyard Tree Cluster 2 (Front of Entrance / Bay 3) */}
          <g className="animate-leaf" style={{ '--dur': '6.8s', '--delay': '-2.4s' } as React.CSSProperties}>
            <path
              d="M668 666 V588 M668 614 L646 594 M668 612 L692 594"
              stroke={p.treeTrunk}
              strokeWidth="7.5"
              strokeLinecap="round"
            />
            <circle cx="628" cy="586" r="40" fill={p.treeBack} />
            <circle cx="712" cy="586" r="44" fill={p.treeBack} />
            <circle cx="668" cy="558" r="50" fill={p.treeMid} />
            <circle cx="652" cy="576" r="32" fill={p.treeFront} />
            <circle cx="696" cy="576" r="32" fill={p.treeFront} />
            <circle cx="754" cy="602" r="34" fill={p.treeMid} />
          </g>

          {/* Lush Tall Right-Side Campus Tree Cluster (Framing Right Tower Just Like Photo!) */}
          <g className="animate-leaf" style={{ '--dur': '8.2s', '--delay': '-1.1s' } as React.CSSProperties}>
            <path
              d="M1132 668 V556 M1234 668 V526 M1328 668 V540"
              stroke={p.treeTrunk}
              strokeWidth="10"
              strokeLinecap="round"
            />
            <circle cx="1104" cy="574" r="56" fill={p.treeBack} />
            <circle cx="1186" cy="534" r="74" fill={p.treeBack} />
            <circle cx="1294" cy="500" r="92" fill={p.treeBack} />
            <circle cx="1380" cy="552" r="84" fill={p.treeBack} />
            <circle cx="1144" cy="566" r="52" fill={p.treeMid} />
            <circle cx="1248" cy="530" r="68" fill={p.treeMid} />
            <circle cx="1340" cy="548" r="64" fill={p.treeMid} />
            <circle cx="1174" cy="582" r="42" fill={p.treeFront} />
            <circle cx="1272" cy="562" r="52" fill={p.treeFront} />
            <circle cx="1064" cy="608" r="38" fill={p.treeMid} />
          </g>

          {/* Soft Framing Far-Left Foliage */}
          <g fill={p.treeMid} opacity="0.92">
            <circle cx="84" cy="616" r="68" fill={p.treeBack} />
            <circle cx="164" cy="624" r="50" />
            <circle cx="116" cy="634" r="46" fill={p.treeFront} />
          </g>

          {/* Students Chatting on the Campus Field */}
          <g fill={p.person} opacity={isNight ? 0.65 : 0.72}>
            <circle cx="516" cy="664" r="4.3" />
            <path d="M511 670 H521 L523 692 H518 L516 681 L514 692 H509 Z" />
            <circle cx="532" cy="666" r="4.1" />
            <path d="M527 672 H537 L539 692 H534 L532 682 L530 692 H525 Z" />
            <circle cx="894" cy="664" r="4.3" />
            <path d="M889 670 H899 L902 692 H897 L894 681 L891 692 H886 Z" />
          </g>

          {/* Gently Drifting Leaves / Petals (Day & Evening) */}
          {!isNight && (
            <g>
              {FLOATING_PETALS.map((pt, idx) => (
                <ellipse
                  key={idx}
                  cx={pt.x}
                  cy={pt.y}
                  rx="3.4"
                  ry="2"
                  fill={isEvening ? '#fb923c' : '#86efac'}
                  className="animate-petal"
                  style={{ '--dur': pt.dur, '--delay': pt.delay } as React.CSSProperties}
                />
              ))}
            </g>
          )}

          {/* Warm Campus Lampposts Along the Front Road */}
          {[286, 728, 1044].map((lx, idx) => (
            <g key={idx}>
              {(isNight || isEvening) && (
                <polygon
                  points={`${lx - 4},616 ${lx + 4},616 ${lx + 68},740 ${lx - 68},740`}
                  fill="url(#lampWarmCone)"
                  opacity={isNight ? 0.95 : 0.45}
                />
              )}
              <line
                x1={lx}
                y1="738"
                x2={lx}
                y2="618"
                stroke={isNight ? '#475569' : '#334155'}
                strokeWidth="3.2"
              />
              <circle
                cx={lx}
                cy="614"
                r="5.5"
                fill={isNight || isEvening ? '#fef08a' : '#e2e8f0'}
              />
            </g>
          ))}

          {/* ================================================================= */}
          {/* 3. CAMPUS FRONT ROAD + LIVE RICKSHAW, BICYCLE & TONTU BUS         */}
          {/* ================================================================= */}
          {/* Seamless Full-Width Curb & Asphalt Road */}
          <rect x="-1200" y="736" width="3840" height="4.5" fill={p.curb} opacity="0.72" />
          <rect x="-1200" y="740.5" width="3840" height="82" fill={p.road} />
          {/* Dashed Center Lane Markings */}
          <line
            x1="-1200"
            y1="773"
            x2="2640"
            y2="773"
            stroke={p.roadStripe}
            strokeWidth="2"
            strokeDasharray="18 16"
            opacity="0.42"
          />

          {/* --- UPPER LANE (Right-to-Left Traffic, y ≈ 734..768) --- */}
          {/* Rickshaw #1 gliding Right -> Left */}
          <g transform="translate(0 726)">
            <g
              className="animate-drive-rtl"
              style={{ '--dur': '26s', '--delay': '-4s' } as React.CSSProperties}
            >
              <g transform="scale(-1 1) translate(-76 0)">
                <DhakaRickshaw hoodColor="#c83e37" trimColor="#f59e0b" isNight={isNight} />
              </g>
            </g>
          </g>

          {/* Student Bicycle #2 gliding Right -> Left */}
          <g transform="translate(0 730)">
            <g
              className="animate-drive-rtl"
              style={{ '--dur': '19s', '--delay': '-12s' } as React.CSSProperties}
            >
              <g transform="scale(-1 1) translate(-52 0)">
                <CampusBicycle frameColor="#10b981" isNight={isNight} />
              </g>
            </g>
          </g>

          {/* Periodic BUTEX "তন্তু" Bus Return Pass (Right -> Left, appears occasionally!) */}
          <g transform="translate(0 709)">
            <g
              className="animate-bus-rtl"
              style={{ '--dur': '54s', '--delay': '-8s' } as React.CSSProperties}
            >
              <g transform="scale(-1 1) translate(-176 0)">
                <ButexTontuBus isNight={isNight} mirrored />
              </g>
            </g>
          </g>

          {/* --- LOWER LANE (Left-to-Right Traffic, y ≈ 762..798) --- */}
          {/* Periodic BUTEX "তন্তু" Bus Gliding Left -> Right (Appears Soon, Then Periodically!) */}
          <g transform="translate(0 736)">
            <g
              className="animate-bus-ltr"
              style={{ '--dur': '44s', '--delay': '-3s' } as React.CSSProperties}
            >
              <ButexTontuBus isNight={isNight} />
            </g>
          </g>

          {/* Student Bicycle #1 gliding Left -> Right */}
          <g transform="translate(0 755)">
            <g
              className="animate-drive-ltr"
              style={{ '--dur': '21s', '--delay': '-10s' } as React.CSSProperties}
            >
              <CampusBicycle frameColor="#38bdf8" isNight={isNight} />
            </g>
          </g>

          {/* Rickshaw #2 gliding Left -> Right */}
          <g transform="translate(0 752)">
            <g
              className="animate-drive-ltr"
              style={{ '--dur': '31s', '--delay': '-21s' } as React.CSSProperties}
            >
              <DhakaRickshaw hoodColor="#1d6b4a" trimColor="#fbbf24" isNight={isNight} />
            </g>
          </g>
        </g>
      </svg>
    </div>
  );
}
