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
  concreteBright: string;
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
    concrete: '#f3f2ec',
    concreteShade: '#d9d8cf',
    concreteBright: '#ffffff',
    windowRecess: '#3c5259',
    glassTop: '#0284c7',
    glassMid: '#0369a1',
    glassBot: '#0c4a6e',
    glassShine: '#7dd3fc',
    butexSignBg: '#ffffff',
    butexText: '#1e5094',
    pilotiDark: '#363d3f',
    treeBack: '#1f5c35',
    treeMid: '#2f7c46',
    treeFront: '#439757',
    treeTrunk: '#6a5544',
    fieldTop: '#6b9445',
    fieldBot: '#879d4b',
    fieldPatch: '#a79f56',
    road: '#4c545c',
    curb: '#e5e7eb',
    person: '#1f2937',
  },
  evening: {
    skyTop: '#df9d7e',
    skyMid: '#f4c6a4',
    skyBot: '#fde4c8',
    cloud: '#fff1e2',
    sunOrMoon: '#f4693c',
    concrete: '#f6e1cc',
    concreteShade: '#d6baa2',
    concreteBright: '#fff4e6',
    windowRecess: '#52444d',
    glassTop: '#356a94',
    glassMid: '#244f76',
    glassBot: '#1b3857',
    glassShine: '#fbd3a8',
    butexSignBg: '#fff5e9',
    butexText: '#1d447d',
    pilotiDark: '#3c3135',
    treeBack: '#1f4733',
    treeMid: '#2e6141',
    treeFront: '#467a4d',
    treeTrunk: '#5a4337',
    fieldTop: '#627c3d',
    fieldBot: '#7d8143',
    fieldPatch: '#b19152',
    road: '#4f4852',
    curb: '#e7d8c9',
    person: '#2b2126',
  },
  night: {
    skyTop: '#0f172a',
    skyMid: '#18243e',
    skyBot: '#243556',
    cloud: '#283858',
    sunOrMoon: '#f4f0dc',
    concrete: '#8a95ae',
    concreteShade: '#68738d',
    concreteBright: '#adb7cd',
    windowRecess: '#172035',
    glassTop: '#164572',
    glassMid: '#103459',
    glassBot: '#0b223d',
    glassShine: '#38bdf8',
    butexSignBg: '#d8e2f0',
    butexText: '#1d4ed8',
    pilotiDark: '#0e1424',
    treeBack: '#0d2621',
    treeMid: '#14382f',
    treeFront: '#1b493d',
    treeTrunk: '#2a2425',
    fieldTop: '#1d362c',
    fieldBot: '#233b2e',
    fieldPatch: '#2c4434',
    road: '#24293a',
    curb: '#64748b',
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

// Deterministic warm lit classrooms across the BUTEX louver wings at night
const LIT_WINDOWS: Array<{ x: number; y: number; w: number }> = [
  { x: 312, y: 314, w: 22 },
  { x: 398, y: 314, w: 26 },
  { x: 548, y: 314, w: 32 },
  { x: 706, y: 314, w: 22 },
  { x: 804, y: 314, w: 24 },
  { x: 1096, y: 314, w: 22 },
  { x: 344, y: 356, w: 24 },
  { x: 590, y: 356, w: 28 },
  { x: 752, y: 356, w: 26 },
  { x: 1138, y: 356, w: 20 },
  { x: 296, y: 398, w: 28 },
  { x: 432, y: 398, w: 22 },
  { x: 678, y: 398, w: 24 },
  { x: 822, y: 398, w: 20 },
  { x: 1084, y: 398, w: 26 },
  { x: 372, y: 440, w: 24 },
  { x: 534, y: 440, w: 34 },
  { x: 728, y: 440, w: 26 },
  { x: 1122, y: 440, w: 22 },
  { x: 416, y: 482, w: 22 },
  { x: 696, y: 482, w: 28 },
  { x: 792, y: 482, w: 24 },
  { x: 1094, y: 482, w: 24 },
];

const FLOATING_PETALS = [
  { x: 380, y: 500, dur: '8.5s', delay: '0s' },
  { x: 620, y: 520, dur: '9.8s', delay: '2.1s' },
  { x: 1120, y: 470, dur: '7.9s', delay: '1.2s' },
  { x: 1210, y: 510, dur: '10.4s', delay: '3.6s' },
  { x: 445, y: 535, dur: '9.1s', delay: '4.5s' },
];

/**
 * Photo-Faithful Flat-Editorial Vector Illustration of the Iconic BUTEX Academic Building
 * & Green Campus Field (Tejgaon, Dhaka), supporting Day (দিন), Evening (সন্ধ্যা), and Night (রাত).
 */
export function ButexCampusScene({ forcedLight, dimmed = false }: ButexCampusSceneProps) {
  const { light } = useTheme();
  const mode = forcedLight ?? light;
  const p = PALETTES[mode];
  const isNight = mode === 'night';
  const isEvening = mode === 'evening';

  // 7 floors on the main left wing (y = 294 .. 530, floor pitch 34px)
  const leftFloors = Array.from({ length: 7 }, (_, i) => 296 + i * 35);
  // 8 floors on the taller right wing below the BUTEX sign (y = 282 .. 554)
  const rightFloors = Array.from({ length: 8 }, (_, i) => 282 + i * 35);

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
      {/* Upper Sky Layer: Stars/Moon or Sun, Clouds & Birds (Full Viewport) */}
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

        {/* Gliding Campus Birds / Crows */}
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

      {/* Bottom-Anchored Architectural BUTEX Campus SVG (Full Building Visible on BOTH Mobile & Desktop) */}
      <svg
        viewBox="195 165 1135 655"
        preserveAspectRatio="xMidYMax slice"
        className="absolute inset-x-0 bottom-0 w-full"
        style={{ height: 'min(74dvh, 64vw)', minHeight: '228px' }}
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id={`glassGrad-${mode}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={p.glassTop} />
            <stop offset="52%" stopColor={p.glassMid} />
            <stop offset="100%" stopColor={p.glassBot} />
          </linearGradient>

          <linearGradient id={`fieldGrad-${mode}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={p.fieldTop} />
            <stop offset="100%" stopColor={p.fieldBot} />
          </linearGradient>

          <radialGradient id="lampWarmCone" cx="50%" cy="8%" r="75%">
            <stop offset="0%" stopColor="#fde047" stopOpacity="0.48" />
            <stop offset="45%" stopColor="#f59e0b" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Distant Soft Horizon Canopy */}
        <g fill={p.treeBack} opacity="0.52">
          <circle cx="88" cy="605" r="78" />
          <circle cx="182" cy="592" r="88" />
          <circle cx="1320" cy="586" r="96" />
          <circle cx="1410" cy="605" r="84" />
        </g>

        {/* ================================================================= */}
        {/* 2. ICONIC BUTEX NEW ACADEMIC BUILDING (MATCHED TO USER PHOTO!)    */}
        {/* ================================================================= */}
        <g id="butex-main-building">
          {/* --- A. LEFT 7-STORY STAGGERED LOUVER WING ON OPEN PILOTIS --- */}
          {/* Shaded Ground-Floor Stilt / Piloti Colonnade */}
          <rect x="268" y="556" width="608" height="106" fill={p.pilotiDark} />
          {/* Tall White Concrete Support Columns (Pilotis) */}
          {[282, 368, 456, 514, 626, 712, 796, 864].map((cx) => (
            <rect key={cx} x={cx} y="556" width="12" height="106" fill={p.concreteShade} />
          ))}
          {/* Recessed Ground-Floor Glass Lobby Entrance (Center-Right) */}
          <rect x="526" y="592" width="100" height="68" fill={p.windowRecess} opacity="0.7" />
          <path
            d="M558 592 V660 M592 592 V660 M526 622 H626"
            stroke={p.concreteShade}
            strokeWidth="1.5"
            strokeOpacity="0.45"
          />

          {/* Main Left Wing White Concrete Slab Shell (x = 264..880, y = 278..560) */}
          <rect
            x="264"
            y="278"
            width="616"
            height="282"
            fill={p.concrete}
            stroke={p.concreteShade}
            strokeWidth="1.5"
          />
          {/* Crisp Roofline Parapet */}
          <rect x="260" y="272" width="624" height="10" fill={p.concreteBright} />

          {/* 3-Bay Architectural Division (Left Louvers | Center Ribbon | Right Louvers) */}
          {leftFloors.map((fy, floorIdx) => {
            const stagger = floorIdx % 2 === 0 ? 0 : 12;
            return (
              <g key={floorIdx}>
                {/* Bay 1: Left Staggered Concrete Louvers (x = 278..496) */}
                <rect x="278" y={fy} width="218" height="26" fill={p.windowRecess} />
                {Array.from({ length: 8 }).map((_, col) => {
                  const lx = 286 + col * 26 + stagger;
                  if (lx > 488) return null;
                  return (
                    <rect
                      key={`l1-${col}`}
                      x={lx}
                      y={fy - 1}
                      width="7"
                      height="28"
                      fill={p.concreteBright}
                    />
                  );
                })}
                {/* Thin secondary window mullions */}
                {Array.from({ length: 8 }).map((_, col) => (
                  <line
                    key={`m1-${col}`}
                    x1={296 + col * 26}
                    y1={fy}
                    x2={296 + col * 26}
                    y2={fy + 26}
                    stroke={p.concreteShade}
                    strokeWidth="1"
                    strokeOpacity="0.45"
                  />
                ))}

                {/* Bay 2: Center Clean Horizontal Ribbon Window Bay (x = 514..632) */}
                <rect x="514" y={fy + 2} width="118" height="22" fill={p.windowRecess} />
                <path
                  d={`M544 ${fy + 2} V${fy + 24} M574 ${fy + 2} V${fy + 24} M604 ${fy + 2} V${fy + 24}`}
                  stroke={p.concreteShade}
                  strokeWidth="1.3"
                  strokeOpacity="0.6"
                />
                {/* Crisp horizontal slab lip */}
                <rect x="510" y={fy + 24} width="126" height="4" fill={p.concreteBright} />

                {/* Bay 3: Inner-Right Staggered Concrete Louvers (x = 648..866) */}
                <rect x="648" y={fy} width="218" height="26" fill={p.windowRecess} />
                {Array.from({ length: 8 }).map((_, col) => {
                  const lx = 656 + col * 26 + stagger;
                  if (lx > 858) return null;
                  return (
                    <rect
                      key={`l3-${col}`}
                      x={lx}
                      y={fy - 1}
                      width="7"
                      height="28"
                      fill={p.concreteBright}
                    />
                  );
                })}
                {Array.from({ length: 8 }).map((_, col) => (
                  <line
                    key={`m3-${col}`}
                    x1={666 + col * 26}
                    y1={fy}
                    x2={666 + col * 26}
                    y2={fy + 26}
                    stroke={p.concreteShade}
                    strokeWidth="1"
                    strokeOpacity="0.45"
                  />
                ))}

                {/* Continuous Floor Slab Projection */}
                <rect x="266" y={fy + 26} width="612" height="5" fill={p.concrete} />
              </g>
            );
          })}

          {/* Crisp Vertical Structural Bay Piers Separating the 3 Bays */}
          <rect x="264" y="278" width="14" height="282" fill={p.concreteBright} />
          <rect x="496" y="278" width="18" height="282" fill={p.concreteBright} />
          <rect x="632" y="278" width="16" height="282" fill={p.concreteBright} />
          <rect x="866" y="278" width="14" height="282" fill={p.concreteBright} />

          {/* --- B. TALL RIGHT-CENTER VIVID BLUE GLASS CURTAIN-WALL CORE --- */}
          {/* Narrow Recessed Stairwell Bay Left of Blue Glass (x = 880..922) */}
          <rect
            x="880"
            y="206"
            width="42"
            height="456"
            fill={p.concreteShade}
          />
          {Array.from({ length: 10 }).map((_, i) => (
            <rect
              key={`st-${i}`}
              x="888"
              y={224 + i * 38}
              width="24"
              height="24"
              fill={p.windowRecess}
            />
          ))}

          {/* Main Elevated Glass Core Frame (x = 922..1046, y = 192..662) */}
          <rect x="922" y="192" width="124" height="470" fill={p.concreteBright} />
          {/* Signature Full-Height Reflective Blue Glass Curtain Wall */}
          <rect
            x="934"
            y="206"
            width="78"
            height="450"
            fill={`url(#glassGrad-${mode})`}
          />
          {/* Diagonal Architectural Glass Sky Reflection Sheen */}
          <polygon
            points="934,270 1012,216 1012,256 934,310"
            fill={p.glassShine}
            opacity={isNight ? 0.14 : 0.28}
          />
          <polygon
            points="934,430 1012,376 1012,402 934,456"
            fill={p.glassShine}
            opacity={isNight ? 0.1 : 0.2}
          />
          {/* Blue Curtain-Wall Mullion Grid */}
          <path
            d="M960 206 V656 M986 206 V656 M934 246 H1012 M934 286 H1012 M934 326 H1012 M934 366 H1012 M934 406 H1012 M934 446 H1012 M934 486 H1012 M934 526 H1012 M934 566 H1012 M934 606 H1012"
            stroke={p.glassShine}
            strokeWidth="1.1"
            strokeOpacity={isNight ? 0.25 : 0.45}
          />
          {/* Tall Bright White Right Tower Pier */}
          <rect x="1012" y="192" width="34" height="470" fill={p.concreteBright} />
          <line x1="1012" y1="192" x2="1012" y2="662" stroke={p.concreteShade} strokeWidth="1.5" />

          {/* --- C. TALL RIGHT WING WITH BOLD BLUE "BUTEX" SIGNAGE BLOCK --- */}
          <rect
            x="1046"
            y="206"
            width="162"
            height="456"
            fill={p.concrete}
            stroke={p.concreteShade}
            strokeWidth="1.5"
          />

          {/* Iconic White Solid Fascia Parapet Carrying Bold Blue "BUTEX" Letters */}
          <rect
            x="1070"
            y="204"
            width="116"
            height="64"
            fill={p.butexSignBg}
            stroke={p.concreteShade}
            strokeWidth="1.5"
          />
          <text
            x="1128"
            y="246"
            textAnchor="middle"
            fill={p.butexText}
            fontSize="26"
            fontWeight="800"
            letterSpacing="1.2"
            style={{ fontFamily: 'var(--font-poppins), system-ui, sans-serif' }}
          >
            BUTEX
          </text>

          {/* Staggered Concrete Louvers Below the BUTEX Signage */}
          {rightFloors.map((fy, floorIdx) => {
            const stagger = floorIdx % 2 === 0 ? 0 : 11;
            return (
              <g key={`rw-${floorIdx}`}>
                <rect x="1060" y={fy} width="134" height="26" fill={p.windowRecess} />
                {Array.from({ length: 5 }).map((_, col) => {
                  const lx = 1068 + col * 24 + stagger;
                  if (lx > 1184) return null;
                  return (
                    <rect
                      key={`rl-${col}`}
                      x={lx}
                      y={fy - 1}
                      width="6.5"
                      height="28"
                      fill={p.concreteBright}
                    />
                  );
                })}
                <rect x="1050" y={fy + 26} width="154" height="5" fill={p.concrete} />
              </g>
            );
          })}

          {/* Warm Amber Glowing Classroom Windows Across Louvers in Night Mode */}
          {isNight && (
            <g>
              {LIT_WINDOWS.map((win, idx) => (
                <rect
                  key={idx}
                  x={win.x}
                  y={win.y}
                  width={win.w}
                  height="18"
                  rx="1"
                  fill="#ffd977"
                  opacity="0.82"
                />
              ))}
              {/* Subtle warm glow inside glass shaft elevator landings */}
              <rect x="942" y="330" width="62" height="22" fill="#ffe7a8" opacity="0.22" />
              <rect x="942" y="450" width="62" height="22" fill="#ffe7a8" opacity="0.18" />
            </g>
          )}
        </g>

        {/* ================================================================= */}
        {/* 3. OPEN GREEN BUTEX CAMPUS FIELD, FOREGROUND TREES & PATHWAY      */}
        {/* ================================================================= */}
        <g id="butex-field-and-trees">
          {/* Open Green Campus Field (বুটেক্স মাঠ) */}
          <rect x="0" y="654" width="1440" height="106" fill={`url(#fieldGrad-${mode})`} />
          {/* Sunlit Grass Field Variation */}
          <ellipse cx="720" cy="706" rx="560" ry="34" fill={p.fieldPatch} opacity="0.45" />
          <ellipse cx="420" cy="726" rx="280" ry="22" fill={p.fieldTop} opacity="0.35" />

          {/* Subtle Turquoise Ground-Edge Fencing Accent (Lower Left & Right) */}
          <rect x="266" y="630" width="118" height="26" fill={isNight ? '#0f4c45' : '#0f9488'} opacity="0.72" rx="2" />
          <rect x="962" y="636" width="76" height="20" fill={isNight ? '#0f4c45' : '#0f9488'} opacity="0.65" rx="2" />

          {/* Two Iconic Leafy Courtyard Trees in Front of Left Wing Pilotis (From User Photo) */}
          <g className="animate-leaf" style={{ '--dur': '7.4s', '--delay': '0s' } as React.CSSProperties}>
            {/* Tree 1 (Left-Center) */}
            <path d="M402 664 V576 M402 606 L378 584 M402 602 L426 582" stroke={p.treeTrunk} strokeWidth="8" strokeLinecap="round" />
            <circle cx="366" cy="566" r="44" fill={p.treeBack} />
            <circle cx="436" cy="564" r="46" fill={p.treeBack} />
            <circle cx="402" cy="534" r="56" fill={p.treeMid} />
            <circle cx="384" cy="552" r="36" fill={p.treeFront} />
            <circle cx="424" cy="550" r="34" fill={p.treeFront} />
          </g>

          <g className="animate-leaf" style={{ '--dur': '6.8s', '--delay': '-2.4s' } as React.CSSProperties}>
            {/* Tree 2 (Center-Left) */}
            <path d="M642 664 V582 M642 610 L620 590 M642 608 L664 590" stroke={p.treeTrunk} strokeWidth="7.5" strokeLinecap="round" />
            <circle cx="610" cy="574" r="40" fill={p.treeBack} />
            <circle cx="674" cy="576" r="38" fill={p.treeBack} />
            <circle cx="642" cy="546" r="50" fill={p.treeMid} />
            <circle cx="628" cy="564" r="32" fill={p.treeFront} />
            <circle cx="662" cy="562" r="28" fill={p.treeFront} />
          </g>

          {/* Tall Lush Right-Side Campus Tree Cluster (From User Photo) */}
          <g className="animate-leaf" style={{ '--dur': '8.2s', '--delay': '-1.1s' } as React.CSSProperties}>
            <path d="M1118 666 V542 M1218 666 V518 M1312 666 V530" stroke={p.treeTrunk} strokeWidth="10" strokeLinecap="round" />
            <circle cx="1096" cy="554" r="66" fill={p.treeBack} />
            <circle cx="1178" cy="512" r="82" fill={p.treeBack} />
            <circle cx="1282" cy="486" r="96" fill={p.treeBack} />
            <circle cx="1364" cy="544" r="86" fill={p.treeBack} />
            <circle cx="1136" cy="548" r="58" fill={p.treeMid} />
            <circle cx="1238" cy="514" r="74" fill={p.treeMid} />
            <circle cx="1328" cy="536" r="68" fill={p.treeMid} />
            <circle cx="1166" cy="566" r="48" fill={p.treeFront} />
            <circle cx="1264" cy="548" r="56" fill={p.treeFront} />
            <circle cx="1064" cy="592" r="46" fill={p.treeMid} />
          </g>

          {/* Soft Framing Far-Left Foliage */}
          <g fill={p.treeMid} opacity="0.92">
            <circle cx="54" cy="610" r="72" fill={p.treeBack} />
            <circle cx="148" cy="618" r="56" />
            <circle cx="96" cy="628" r="52" fill={p.treeFront} />
          </g>

          {/* Subtle Editorial Silhouettes of Students Chatting on the Campus Field */}
          <g fill={p.person} opacity={isNight ? 0.65 : 0.72}>
            {/* Pair chatting near center-left field */}
            <circle cx="526" cy="656" r="4.5" />
            <path d="M521 662 H531 L533 684 H528 L526 673 L524 684 H519 Z" />
            <circle cx="542" cy="658" r="4.3" />
            <path d="M537 664 H547 L549 684 H544 L542 674 L540 684 H535 Z" />
            {/* Student walking with backpack near right */}
            <circle cx="904" cy="656" r="4.5" />
            <path d="M899 662 H909 L912 684 H907 L904 673 L901 684 H896 Z" />
          </g>

          {/* Gently Drifting Leaves / Petals */}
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

          {/* Warm Campus Lampposts (Glowing in Evening & Night) */}
          {[312, 748, 1028].map((lx, idx) => (
            <g key={idx}>
              {(isNight || isEvening) && (
                <polygon
                  points={`${lx - 4},610 ${lx + 4},610 ${lx + 68},748 ${lx - 68},748`}
                  fill="url(#lampWarmCone)"
                  opacity={isNight ? 0.95 : 0.45}
                />
              )}
              <line
                x1={lx}
                y1="744"
                x2={lx}
                y2="612"
                stroke={isNight ? '#475569' : '#334155'}
                strokeWidth="3.2"
              />
              <circle
                cx={lx}
                cy="608"
                r="5.5"
                fill={isNight || isEvening ? '#fef08a' : '#e2e8f0'}
              />
            </g>
          ))}

          {/* Clean Bottom Campus Walkway / Road Strip (Hosts Unobtrusive Footer Disclaimer) */}
          <rect x="0" y="754" width="1440" height="4" fill={p.curb} opacity="0.7" />
          <rect x="0" y="758" width="1440" height="62" fill={p.road} />
        </g>
      </svg>
    </div>
  );
}
