# 04 — Bengali UI, Design System & BUTEX Campus SVG Specification

## 1. Visual Philosophy & 100% Bengali Interface Rule

Inspired by the nostalgic campus atmosphere of `badamtola.boraq.io` and the serene, distraction-free chat focus of `twostrangers.bd`, the interface feels like an quiet evening walk across the **BUTEX Tejgaon campus**—grounded in textile geometry, terracotta brick warmth, and soft lamppost glow.

- **Strict 100% Bengali UI**: Every label, button, badge, placeholder, counter, toast, modal, and error state is rendered exclusively in natural Bangladeshi Bengali. Even dynamic counters and timers convert digits via `toBengaliDigits()` (`0-9` → `০-৯`).
- **Zero Raster Bloat**: No external photographs or heavy PNGs are loaded. All scenery and textile motifs are code-drawn inline SVGs (`< 18 KB` total) animated exclusively with GPU-composited `transform` and `opacity`.

---

## 2. `Hind Siliguri` Font & Bengali Typography Setup

Configured in `src/app/layout.tsx` (`<html lang="bn" suppressHydrationWarning>`) using `next/font/google`:

```tsx
import { Hind_Siliguri } from 'next/font/google';

export const hindSiliguri = Hind_Siliguri({
  subsets: ['bengali', 'latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-hind-siliguri',
  display: 'swap',
});
```

### Bengali Optical Rules
- **Line Height**: `line-height: 1.65` (`leading-[1.65]`) on chat bubbles and body copy so upper/lower Bengali vowel signs (*কার*, *চন্দ্রবিন্দু*, *রেফ*, *ফলা*) never clip.
- **Letter Spacing**: Strictly `letter-spacing: 0` (`tracking-normal`) on all Bengali text so horizontal *মাত্রা* (headline bar) connections remain unbroken.
- **Type Scale**:
  - Hero Title: `2rem`–`2.5rem` (`font-bold`, `leading-[1.3]`)
  - Card / Modal Heading: `1.25rem` (`font-semibold`)
  - Chat Message Body: `0.975rem` (`15.6px`, `font-normal`, `leading-[1.65]`)
  - Badges / Micro-labels / Counters: `0.78rem` (`font-medium`)

---

## 3. Color Palette & Glassmorphism Design Tokens

Colors are sampled directly from real BUTEX campus landmarks: **Terracotta Gate Brick**, **Loom Navy Signage**, **Sky-Blue Curtain-Wall Glass**, **Shaheed Minar Crimson**, and **Courtyard Marigold**.

```css
:root {
  /* Light Mode — "সোনালি বিকেল" (Golden Hour Campus) */
  --bg-canvas: #FDF8F2;
  --text-primary: #1C1917;
  --text-secondary: #57534E;
  --text-muted: #78716C;

  /* Brand & Landmark Accents */
  --accent-terracotta: #B8523B;      /* Main Gate exposed brick */
  --accent-terracotta-hover: #9E432E;
  --accent-loom-navy: #1B365D;       /* Gate & portico Bengali signboard */
  --accent-sky-glass: #0284C7;       /* Academic building reflective stairwell */
  --accent-minar-crimson: #D92D20;   /* Shaheed Minar red sun disc */
  --accent-marigold: #D97706;        /* Courtyard semicircular planter */
  --accent-verified: #0D9488;        /* Verified BUTEX student badge */

  /* Glassmorphism Tokens (Light) */
  --glass-surface: rgba(255, 252, 247, 0.68);
  --glass-surface-elevated: rgba(255, 255, 255, 0.82);
  --glass-border: rgba(255, 255, 255, 0.55);
  --glass-border-subtle: rgba(184, 82, 59, 0.14);
  --glass-shadow: 0 12px 40px -8px rgba(27, 54, 93, 0.12);

  /* Chat Bubbles (Light) */
  --bubble-self-bg: #1B365D;
  --bubble-self-text: #F8FAFC;
  --bubble-peer-bg: rgba(255, 255, 255, 0.88);
  --bubble-peer-text: #1C1917;
}

.dark {
  /* Dark Mode — "তারার রাত" (Starry Lamppost Campus) */
  --bg-canvas: #0B1120;
  --text-primary: #F1F5F9;
  --text-secondary: #CBD5E1;
  --text-muted: #94A3B8;

  /* Brand & Landmark Accents */
  --accent-terracotta: #E07A5F;
  --accent-terracotta-hover: #F28F73;
  --accent-loom-navy: #38BDF8;
  --accent-sky-glass: #38BDF8;
  --accent-minar-crimson: #EF4444;
  --accent-marigold: #F59E0B;
  --accent-verified: #2DD4BF;

  /* Glassmorphism Tokens (Dark) */
  --glass-surface: rgba(15, 23, 42, 0.64);
  --glass-surface-elevated: rgba(30, 41, 59, 0.78);
  --glass-border: rgba(255, 255, 255, 0.12);
  --glass-border-subtle: rgba(148, 163, 184, 0.16);
  --glass-shadow: 0 16px 48px -10px rgba(2, 6, 23, 0.65);

  /* Chat Bubbles (Dark) */
  --bubble-self-bg: #B8523B;
  --bubble-self-text: #FFF7ED;
  --bubble-peer-bg: rgba(30, 41, 59, 0.85);
  --bubble-peer-text: #F1F5F9;
}
```

### Standard Glass Card Utility Class
`backdrop-blur-xl backdrop-saturate-150 bg-[var(--glass-surface)] border border-[var(--glass-border)] shadow-[var(--glass-shadow)] rounded-2xl`

---

## 4. Real BUTEX Campus Architectural Findings & Layered SVG Blueprint

Based on visual research of official campus imagery on `https://www.butex.edu.bd` (`ButexParallax.jpg`, `BUTEXOutScene.jpg`, `Campus-3.jpg`, `SaheedMinar.jpg`, `BUTEXNIght.jpg`, and the main hero slider), our procedural SVG (`<svg viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice">`) faithfully captures four real BUTEX landmarks:

### 4.1 Verified Architectural Landmarks to Draw in Code
1. **Main Gate (Open-Top Twin Brick & Cream Pillars)**:
   - **No overhead arch or lintel beam**: The BUTEX Main Gate consists of **two open-top monumental rectangular pillars** flanking the entrance road.
   - **Material Split**: Lower `~65%` is **terracotta/reddish-brown running-bond brick** (`#A94A35` / `#8C3926` mortar lines); upper `~35%` features a flush **off-white/cream vertical plaster panel** (`#F5EFE6`).
   - **Authentic Signage**:
     - Left pillar upper cream panel: Circular dark-navy **BUTEX university emblem silhouette** (`#1B365D`).
     - Right pillar upper cream panel: 3-line stacked dark-navy Bengali text (`বাংলাদেশ` / `টেক্সটাইল` / `বিশ্ববিদ্যালয়`).
   - **Flanking Walls**: Left side continues into an off-white panelled perimeter wall with a navy-bordered upper signboard strip (`BANGLADESH UNIVERSITY OF TEXTILES` rendered as a crisp geometric micro-bar); right side features the stepped cream guard-booth window molding and black vertical iron spear-picket fence (`#1E293B`).
2. **Academic Buildings (Dual-Era Depth Composition)**:
   - **Background High-Rise (10-Story New Academic Tower)**: Clean white modernist frame (`#F1F5F9` day / `#1E293B` night) with rhythmic vertical sun-breaker fins, horizontal dark-glass window bands accented by thin maroon sill strips (`#881337`), and its signature **full-height sky-blue reflective glass curtain-wall shaft** (`#38BDF8` / `#0284C7`).
   - **Midground Iconic 4-Story Front Academic Building**: Flat-roofed horizontal modernist block featuring a **deep off-white brise-soleil ("egg-crate") concrete grid** framing **muted terracotta/salmon-pink recessed wall bays** (`#D98A76`), a **3-bay vertical sky-blue glass stairwell strip**, and the projecting **1-story slate-blue flat-roofed entrance portico** (`#64748B` / `#475569`) supported by square cream columns with a deep-navy Bengali signboard strip.
3. **BUTEX Shaheed Minar**:
   - Raised stepped white plinth set amidst courtyard greenery.
   - **White concrete frame columns**: Taller central double-column frame (angled gently forward at the upper crown in classic Central Shaheed Minar tradition) flanked by two descending angled white side frames on each side.
   - **Signature BUTEX Detail**: **Black vertical iron grille bars** inside the white pillars carrying **vivid red Bengali letter cutouts (`অ`, `আ`, `ক`, `ব`, `য`)**, set in front of a **glowing crimson circular sun disc** (`#D92D20`) and a low white backdrop wall.
4. **Courtyard Pathways, Semicircular Marigold Planter & Greenery**:
   - Curving **charcoal-grey paved campus driveway** edged with **crisp white-painted concrete curbs**.
   - Signature **semicircular raised concrete island planter** filled with clusters of **bright orange and golden-yellow marigolds (`গাঁদা ফুল`)** and low rounded emerald hedges along the building base.
   - **Campus Trees**: Dense mahogany/rain-tree foliage canopies, a fan-shaped **traveller's palm**, and tall **coconut palms with traditional red-and-white painted lower trunks**.
   - **Campus Streetlights**: Slender curved-arm silver/charcoal pole lampposts lining the curving curb.

### 4.2 Seven-Layer SVG Z-Stack & Day/Night Transitions

All layers cross-fade smoothly (`transition: fill 700ms ease, opacity 700ms ease`) when toggling Light/Dark mode:

| Layer ID | Z-Order | Elements Drawn | Day ("সোনালি বিকেল") State | Night ("তারার রাত") State & Animation |
| :--- | :---: | :--- | :--- | :--- |
| `L0-sky` | 0 | Sky `<linearGradient>`, sun/moon, stars, clouds | Warm golden-hour gradient (`#FDE68A` → `#FED7AA` → `#BAE6FD`), low amber sun halo, 3 drifting clouds (`60s` horizontal `translateX` loop) | Deep indigo-midnight gradient (`#050814` → `#0F172A` → `#1E1B4B`), crescent moon, 28 twinkling star `<circle>` nodes (`3s`–`6s` staggered opacity pulse) |
| `L1-tower` | 1 | 10-story New Academic Tower (right-center horizon) | Crisp warm-white concrete fins, sky-blue reflective glass curtain shaft | Muted slate silhouette with 18 warm amber lit classroom windows (`#FBBF24` at `0.75` opacity) + dark cyan glass reflection |
| `L2-academic` | 2 | 4-story Egg-Crate Front Academic Building + Slate-Blue Portico + Rear Canopy Trees | Cream brise-soleil grid, salmon-terracotta recessed bays, navy fascia signboard, lush emerald mahogany canopy | Cool moonlight shadows on egg-crate grid, warm interior window glow + illuminated portico ceiling downlight |
| `L3-courtyard` | 3 | BUTEX Shaheed Minar + Curving White-Curbed Road + Semicircular Marigold Planter + Red/White-Trunk Palms | Crisp chalk-white Minar frames, red Bangla letters on black grille, vivid crimson sun disc, bright orange/yellow marigold dots, gently swaying palm fronds (`5s` `rotate()` CSS sway) | Soft uplight glow (`<radialGradient>`) illuminating the white Shaheed Minar & crimson disc from the plinth base |
| `L4-gate` | 4 | Foreground Left & Right Open-Top Terracotta-Brick Main Gate Pillars + Cream Upper Panels + Spear Fence | Rich `#B8523B` brickwork courses, `#F5EFE6` upper panels with navy seal (left) & 3-line Bangla script silhouette (right) | Framed dark brick silhouette warmed on inner faces by gate streetlamp spill |
| `L5-lighting` | 5 | Curved-arm Campus Lampposts + Light Cones + Atmospheric Particles | Lampposts off; 8 subtle golden afternoon dust motes drifting upward | Warm tungsten `<radialGradient>` cones (`#F59E0B` → transparent) cast onto curving curb + 10 gentle yellow-green fireflies (`জোনাকি`) drifting near hedges |
| `L6-weave` | 6 | Full-bleed micro textile warp/weft `<pattern>` overlay | `opacity: 0.03` warm linen weave | `opacity: 0.035` silver-indigo weave |

*Accessibility & Performance*: Respects `@media (prefers-reduced-motion: reduce)` by freezing cloud, palm, star, and firefly keyframes. When the user enters an active chat room, SVG keyframe animations pause (`animation-play-state: paused`) behind the glass blur so mobile battery/CPU usage drops to near zero during typing.

---

## 5. Six Switchable Chat Backgrounds (`localStorage`)

Users can switch the active chat canvas background anytime from the top-right palette button (`"পটভূমি"`). Selection persists in `localStorage`:

- **Storage Key**: `butex_chat_bg_v1`
- **Default Value**: `'campus_live'`
- **Fallback Behavior**: Invalid or missing value falls back cleanly to `'campus_live'`.

| ID (`BgThemeId`) | Bengali Title | Visual Implementation (100% Code / CSS / Inline SVG Pattern) | Light Variant | Dark Variant |
| :--- | :--- | :--- | :--- | :--- |
| `campus_live` | **বুটেক্স ক্যাম্পাস** *(Default)* | Frosted glass layer (`backdrop-blur-2xl`) over the live Day/Night BUTEX Campus SVG scene | Warm golden-hour campus glow through frosted ivory glass | Starry lamppost & lit academic building glow through frosted slate glass |
| `jamdani_weave` | **জামদানি বুনন** | Repeating geometric Jamdani diamond-flora SVG `<pattern width="48" height="48">` (`stroke-width="0.8"`) | `#FAF5EE` base with `#B8523B` terracotta motif at `7%` opacity | `#0D1526` base with `#E07A5F` copper-gold motif at `8%` opacity |
| `badamtola_breeze` | **বাদামতলার বিকেল** | Multi-stop soft radial mesh gradient evoking shaded courtyard leaves & afternoon tea warmth | Soft apricot `#FDE8D7`, sage `#E2ECE9`, and cream `#FFFDF9` | Muted burnt-amber `#2A1810`, deep forest `#0F241D`, and `#0B1120` |
| `starry_tejgaon` | **রাতের ক্যাম্পাস** | Atmospheric night sky canvas with static micro-starfield SVG dots and lower-corner tungsten lamppost glow | Soft twilight periwinkle `#E0E7FF` → warm horizon `#FDE68A` | Deep midnight `#070B19` with `#F59E0B` `12%` radial corner glow |
| `muslin_mist` | **মসলিন কুয়াশা** | Ultra-minimalist distraction-free matte surface with `1px` orthogonal warp-and-weft muslin micro-grid | Pure warm alabaster `#F8F7F4` + `3%` stone gridlines | Deep charcoal `#111827` + `3%` slate gridlines |
| `borsha_rain` | **বর্ষার জানালা** | Monsoon window vibe with cool teal-slate gradient and subtle diagonal `15deg` translucent rain-streak SVG overlay | Misty monsoon sky `#E2E8F0` → `#CBD5E1` with soft white streaks | Deep rainy night `#0F172A` → `#132A38` with subtle cyan-silver streaks |

---

## 6. Complete 100% Bengali UI Copy Dictionary (`src/lib/i18n/bn.ts`)

Every user-facing string in the application is sourced from this single dictionary:

```ts
export const BN_COPY = {
  meta: {
    title: 'বুটেক্স আড্ডা — বেনামী ক্যাম্পাস চ্যাট',
    description:
      'বাংলাদেশ টেক্সটাইল বিশ্ববিদ্যালয়ের শিক্ষার্থীদের জন্য শতভাগ গোপনীয় ও নান্দনিক বেনামী আড্ডার প্ল্যাটফর্ম।',
  },

  header: {
    brandName: 'বুটেক্স আড্ডা',
    brandSubtitle: 'বেনামী ক্যাম্পাস কথোপকথন',
    themeLightLabel: 'সোনালি বিকেল',
    themeDarkLabel: 'তারার রাত',
    bgPickerButton: 'পটভূমি',
    verifiedBadge: 'বুটেক্স ভেরিফায়েড',
    guestBadge: 'গেস্ট মোড',
    verifyNowButton: 'ভেরিফাই করুন',
  },

  lobby: {
    heroHeadline: 'পরিচয় গোপন রেখেই গল্প হোক চেনা ক্যাম্পাসের মানুষের সাথে',
    heroSubtext:
      'কোনো চ্যাট ডাটাবেসে সংরক্ষণ করা হয় না। ট্যাব বন্ধ করলেই সব কথোপকথন চিরতরে মুছে যায়।',
    filterLabel: 'কার সাথে যুক্ত হতে চান?',
    filterVerifiedOnly: 'শুধু বুটেক্স ভেরিফায়েড',
    filterVerifiedHint: 'শুধুমাত্র @butex.edu.bd ইমেইল যাচাইকৃত শিক্ষার্থীদের সাথে কথা বলুন',
    filterEveryone: 'সবাই (গেস্টসহ)',
    filterEveryoneHint: 'ভেরিফায়েড শিক্ষার্থী এবং গেস্ট—সবার সাথে দ্রুত যুক্ত হোন',
    filterLockedNotice: '“শুধু বুটেক্স ভেরিফায়েড” ফিল্টার ব্যবহার করতে প্রথমে ক্যাম্পাস ইমেইল ভেরিফাই করুন।',
    onlineCountTemplate: 'এখন লবিতে আছেন {count} জন',
    startChatCta: 'আড্ডা শুরু করুন',
    searchingTitle: 'সহপাঠী খোঁজা হচ্ছে...',
    searchingSubtext: 'একটু অপেক্ষা করুন, ক্যাম্পাসের কারও সাথে সংযোগ তৈরি হচ্ছে।',
    cancelSearchButton: 'বাতিল করুন',
    privacyFootnote: 'শতভাগ মেসেজ-বিহীন ডাটাবেস • ফোন নম্বর ও সোশ্যাল আইডি আদান-প্রদান নিষিদ্ধ',
  },

  verification: {
    modalTitle: 'বুটেক্স শিক্ষার্থী যাচাইকরণ',
    modalBody:
      'আপনার অফিশিয়াল @butex.edu.bd ইমেইলে একটি ৬ সংখ্যার কোড পাঠানো হবে। আপনার ইমেইল কখনোই সংরক্ষণ বা চ্যাটের সাথে যুক্ত করা হয় না।',
    emailPlaceholder: 'আপনার ইমেইল (যেমন: student@butex.edu.bd)',
    sendOtpButton: 'কোড পাঠান',
    otpPlaceholder: '৬ সংখ্যার কোড লিখুন',
    confirmOtpButton: 'যাচাই সম্পন্ন করুন',
    invalidDomainError: 'শুধুমাত্র বৈধ @butex.edu.bd ইমেইল ঠিকানা গ্রহণযোগ্য।',
    invalidOtpError: 'কোডটি সঠিক নয় বা মেয়াদ শেষ হয়েছে। আবার চেষ্টা করুন।',
    verifiedSuccessToast: 'অভিনন্দন! আপনার ডিভাইসে ৩০ দিনের জন্য বুটেক্স ভেরিফায়েড ব্যাজ যুক্ত হয়েছে।',
    closeButton: 'বন্ধ করুন',
  },

  chat: {
    connectedBannerVerified: 'একজন বুটেক্স ভেরিফায়েড সহপাঠীর সাথে যুক্ত হয়েছেন',
    connectedBannerGuest: 'একজন অপরিচিত ক্যাম্পাস বন্ধুর সাথে যুক্ত হয়েছেন',
    icebreakerHint: 'শালীনভাবে সালাম বা শুভেচ্ছা জানিয়ে কথা শুরু করুন। ব্যক্তিগত তথ্য শেয়ার করবেন না।',
    peerBadgeVerified: 'বুটেক্স ভেরিফায়েড',
    peerBadgeGuest: 'গেস্ট ব্যবহারকারী',
    typingIndicator: 'সহপাঠী লিখছেন...',
    inputPlaceholder: 'এখানে আপনার কথা লিখুন...',
    sendButtonAria: 'বার্তা পাঠান',
    charCounterTemplate: '{current}/৩০০',
    skipButton: 'পরবর্তী',
    skipConfirmButton: 'নিশ্চিত?',
    leaveButton: 'বের হোন',
    reportButton: 'রিপোর্ট',
    youLabel: 'আপনি',
    strangerLabel: 'সহপাঠী',
    peerDisconnectedTitle: 'সহপাঠী কথোপকথন ছেড়ে চলে গেছেন',
    peerDisconnectedSub: 'চাইলে নতুন কারও সাথে আবার আড্ডা শুরু করতে পারেন।',
    findNextCta: 'নতুন কাউকে খুঁজুন',
    backToLobbyCta: 'লবিতে ফিরে যান',
  },

  backgrounds: {
    drawerTitle: 'চ্যাটের পটভূমি বেছে নিন',
    campus_live: 'বুটেক্স ক্যাম্পাস',
    jamdani_weave: 'জামদানি বুনন',
    badamtola_breeze: 'বাদামতলার বিকেল',
    starry_tejgaon: 'রাতের ক্যাম্পাস',
    muslin_mist: 'মসলিন কুয়াশা',
    borsha_rain: 'বর্ষার জানালা',
  },

  guards: {
    phoneBlocked:
      'নিরাপত্তার স্বার্থে চ্যাটে কোনো ফোন নম্বর বা সংখ্যায় লেখা নম্বর শেয়ার করা যাবে না।',
    socialBlocked:
      'নিরাপত্তার স্বার্থে ফেসবুক, ইনস্টাগ্রাম, হোয়াটসঅ্যাপ, টেলিগ্রাম বা কোনো আইডি/লিংক শেয়ার করা নিষিদ্ধ।',
    rateLimited: 'অনুগ্রহ করে একটু ধীরে পাঠান (প্রতি সেকেন্ডে সর্বোচ্চ ১টি বার্তা)।',
    tooLong: 'বার্তাটি ৩০০ অক্ষরের মধ্যে সংক্ষিপ্ত করুন।',
    duplicateFlood: 'একই বার্তা বারবার পাঠাবেন না।',
    mediaBlocked: 'এখানে শুধুমাত্র সাধারণ টেক্সট বার্তা পাঠানো যাবে।',
    mildStrike1:
      'সতর্কবার্তা (১/২): অনুগ্রহ করে শালীন ভাষা ব্যবহার করুন। ৩য় বার নিয়ম ভাঙলে ডিভাইস ব্যান হবে।',
    mildStrike2:
      'চূড়ান্ত সতর্কবার্তা (২/২): পরবর্তীবার অশালীন শব্দ ব্যবহার করলে আপনার ডিভাইস ২৪ ঘণ্টার জন্য ব্লক করা হবে।',
  },

  reportModal: {
    title: 'ব্যবহারকারীর বিরুদ্ধে রিপোর্ট করুন',
    subtitle: '৩ জন ভিন্ন ব্যবহারকারী রিপোর্ট করলে অভিযুক্ত ডিভাইস স্বয়ংক্রিয়ভাবে ব্যান হবে।',
    reasonHarassment: 'অশালীন আচরণ বা হয়রানি',
    reasonContact: 'ফোন নম্বর বা সোশ্যাল আইডি চাওয়া',
    reasonSpam: 'স্প্যাম বা বিরক্তিকর বার্তা',
    reasonOther: 'অন্যান্য নীতিমালা লঙ্ঘন',
    submitButton: 'রিপোর্ট জমা দিন ও চ্যাট ছাড়ুন',
    cancelButton: 'ফিরে যান',
    submittedToast: 'রিপোর্ট গ্রহণ করা হয়েছে। নিরাপদ ক্যাম্পাস পরিবেশ বজায় রাখতে ধন্যবাদ।',
  },

  banScreen: {
    tempTitle: 'আপনার ডিভাইস সাময়িকভাবে সীমাবদ্ধ করা হয়েছে',
    tempBody:
      'কমিউনিটি নীতিমালা লঙ্ঘন বা একাধিক রিপোর্টের কারণে এই ডিভাইস থেকে ২৪ ঘণ্টার জন্য চ্যাট বন্ধ রয়েছে।',
    remainingTimeTemplate: 'পুনরায় চালুর সম্ভাব্য সময় বাকি: {hours} ঘণ্টা {minutes} মিনিট',
    permTitle: 'এই ডিভাইস থেকে প্রবেশ স্থায়ীভাবে বন্ধ করা হয়েছে',
    permBody:
      'গুরুতর হয়রানি বা বারবার নীতিমালা লঙ্ঘনের কারণে বুটেক্স আড্ডায় আপনার ডিভাইসটি স্থায়ীভাবে ব্লক করা হয়েছে।',
  },
} as const;
```
