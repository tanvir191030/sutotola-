/**
 * Smart Client + Server Security Filter (`lib/securityFilter.ts`)
 *
 * Pure isomorphic module shared by:
 * - Outgoing message pre-flight guard
 * - Zero-trust inbound peer Broadcast guard (blocks tampered DevTools peers)
 * - Optional server validation
 *
 * Enforces:
 * 1. Rate Limit (max 1 msg/sec) & 300-char limit + duplicate flood guard
 * 2. Phone number blocker (English digits, Bangla digits ০-৯, spaced/dashed, spelled words + 3-msg split buffer)
 * 3. Social account & link blocker (FB, Insta, Snap, WhatsApp, Telegram, Discord, TikTok, Messenger, @handles, sharing phrases)
 * 4. Bangla + Banglish + English two-tier profanity engine with aggressive obfuscation normalization
 */

export const MAX_MESSAGE_CHARS = 300;
export const MIN_MESSAGE_INTERVAL_MS = 1000;

export type SecurityViolationReason =
  | 'empty'
  | 'too_long'
  | 'rate_limited'
  | 'duplicate'
  | 'phone'
  | 'social'
  | 'mild_profanity'
  | 'severe_abuse';

export interface SecurityCheckOptions {
  lastSentAt?: number;
  now?: number;
  /** Up to 2 recent sent/received messages for catching multi-message split phone numbers & duplicate floods */
  recentMessages?: string[];
  /** Receiver guard uses slightly relaxed interval (900ms) for network jitter */
  minIntervalMs?: number;
}

export interface SecurityCheckResult {
  allowed: boolean;
  reason?: SecurityViolationReason;
  severity: 'none' | 'mild' | 'severe';
  warningBn?: string;
}

/* ============================================================================
 * 1. Phone Number Detector (Digits, Bangla Digits, Spaced/Symbol, Word-Spelled)
 * ============================================================================ */

const BANGLA_TO_ASCII_DIGIT: Record<string, string> = {
  '০': '0',
  '১': '1',
  '২': '2',
  '৩': '3',
  '৪': '4',
  '৫': '5',
  '৬': '6',
  '৭': '7',
  '৮': '8',
  '৯': '9',
};

const WORD_TO_DIGIT: Record<string, string> = {
  // English number words
  zero: '0',
  oh: '0',
  one: '1',
  two: '2',
  three: '3',
  four: '4',
  five: '5',
  six: '6',
  seven: '7',
  eight: '8',
  nine: '9',
  // Bangla script number words
  'শূন্য': '0',
  'শুন্য': '0',
  'এক': '1',
  'দুই': '2',
  'তিন': '3',
  'চার': '4',
  'পাঁচ': '5',
  'পাচ': '5',
  'ছয়': '6',
  'ছয়': '6',
  'সাত': '7',
  'আট': '8',
  'নয়': '9',
  'নয়': '9',
  // Banglish number words
  shunno: '0',
  sunno: '0',
  ek: '1',
  dui: '2',
  tin: '3',
  teen: '3',
  char: '4',
  pach: '5',
  panch: '5',
  choy: '6',
  chhoy: '6',
  shat: '7',
  sat: '7',
  aat: '8',
  noy: '9',
};

const MULTIPLIER_WORDS: Record<string, number> = {
  double: 2,
  triple: 3,
  'ডাবল': 2,
  'ট্রিপল': 3,
};

function foldDigitsToAscii(raw: string): string {
  const nfkc = raw
    .normalize('NFKC')
    .replace(/[\u200B-\u200F\u202A-\u202E\uFEFF]/g, '');
  return nfkc.replace(/[০-৯]/g, (ch) => BANGLA_TO_ASCII_DIGIT[ch] ?? ch);
}

/**
 * Extracts contiguous / near-adjacent digit clusters from digits, numeric-context lookalikes (O17 -> 017),
 * and English/Bangla/Banglish spelled-out number words (including double/triple multipliers).
 *
 * Resets a cluster whenever 2+ unrelated non-numeric words appear in between, so normal long
 * paragraphs mentioning a batch year + class times ("২০২২ ব্যাচ, ৮টায় ক্লাস, ১০টায় ল্যাব")
 * are NEVER falsely flagged as phone numbers.
 */
export function extractPhoneDigitSignals(raw: string): {
  digitStream: string;
  clusters: string[];
  maxClusterWordCount: number;
  wordNumberCount: number;
} {
  const folded = foldDigitsToAscii(raw).toLowerCase();

  // Replace letter lookalikes only inside digit-heavy clusters (e.g., O1712... or 017-l234)
  const lookalikeFixed = folded.replace(
    /(?=[0-9oOlI\s\-._/+()]{6,})[0-9oOlI\s\-._/+()]+/g,
    (cluster) => {
      const realDigits = (cluster.match(/[0-9]/g) ?? []).length;
      if (realDigits < 3) return cluster;
      return cluster.replace(/[oO]/g, '0').replace(/[lI]/g, '1');
    }
  );

  // Tokenize words & digit fragments while ignoring punctuation separators
  const tokens = lookalikeFixed
    .split(/[\s\-._/+(),:;!?|]+/)
    .filter(Boolean);

  const clusters: string[] = [];
  let currentCluster = '';
  let currentWordNums = 0;
  let maxClusterWordCount = 0;
  let totalWordNumbers = 0;
  let nonDigitGap = 0;

  const flushCluster = () => {
    if (currentCluster.length > 0) {
      clusters.push(currentCluster);
      if (currentWordNums > maxClusterWordCount) {
        maxClusterWordCount = currentWordNums;
      }
      currentCluster = '';
      currentWordNums = 0;
    }
  };

  for (let i = 0; i < tokens.length; i++) {
    const tok = tokens[i];

    // Multiplier ("double five" / "ডাবল সাত")
    const mult = MULTIPLIER_WORDS[tok];
    if (mult && i + 1 < tokens.length) {
      const next = tokens[i + 1];
      const nextDigit = WORD_TO_DIGIT[next] ?? (/^[0-9]$/.test(next) ? next : null);
      if (nextDigit) {
        currentCluster += nextDigit.repeat(mult);
        currentWordNums += mult;
        totalWordNumbers += mult;
        nonDigitGap = 0;
        i += 1;
        continue;
      }
    }

    if (WORD_TO_DIGIT[tok]) {
      currentCluster += WORD_TO_DIGIT[tok];
      currentWordNums += 1;
      totalWordNumbers += 1;
      nonDigitGap = 0;
      continue;
    }

    // Pure digit run or digit-heavy token (e.g. "+8801712", "017-123")
    const digitsInTok = tok.replace(/[^0-9]/g, '');
    if (digitsInTok.length > 0 && digitsInTok.length >= tok.length - 1) {
      currentCluster += digitsInTok;
      nonDigitGap = 0;
      continue;
    }

    // Allow at most 1 short connector word inside an obfuscated phone number (e.g. "017 ar 12345678")
    nonDigitGap += 1;
    if (nonDigitGap >= 2 || tok.length > 4) {
      flushCluster();
    }
  }
  flushCluster();

  const longestCluster = clusters.reduce((a, b) => (b.length > a.length ? b : a), '');
  return {
    digitStream: longestCluster,
    clusters,
    maxClusterWordCount,
    wordNumberCount: totalWordNumbers,
  };
}

export function detectPhoneNumber(raw: string, recentMessages: string[] = []): boolean {
  const { clusters, maxClusterWordCount } = extractPhoneDigitSignals(raw);

  for (const cluster of clusters) {
    // 1. Bangladeshi mobile prefix (013–019, optional +88) with >= 7 digits total
    if (/(?:88)?01[3-9]\d{4,}/.test(cluster)) {
      return true;
    }

    // 2. Any 8+ contiguous/near-adjacent digits in a single cluster (catches phone numbers while sparing short IDs/dates)
    if (/\d{8,}/.test(cluster)) {
      return true;
    }

    // 3. Spelled-out BD prefix ("zero one seven" / "শূন্য এক সাত")
    if (maxClusterWordCount >= 3 && /(?:88)?01[3-9]/.test(cluster)) {
      return true;
    }
  }

  // 4. Five or more adjacent spelled-out number words in one cluster
  if (maxClusterWordCount >= 5) {
    return true;
  }

  // 5. Rolling 3-message split guard (blocks splitting "01712" then "345678" across short consecutive messages)
  const trimmedLen = raw.trim().length;
  const currentMax = clusters.reduce((a, b) => (b.length > a.length ? b : a), '');
  if (recentMessages.length > 0 && currentMax.length >= 3 && trimmedLen <= 40) {
    const recentShortStreams = recentMessages
      .slice(-2)
      .filter((m) => m.trim().length <= 40)
      .map((m) => extractPhoneDigitSignals(m).digitStream)
      .filter((s) => s.length >= 3);

    if (recentShortStreams.length > 0) {
      const combinedStream = recentShortStreams.join('') + currentMax;
      if (/(?:88)?01[3-9]\d{8}/.test(combinedStream) || combinedStream.length >= 10) {
        return true;
      }
    }
  }

  return false;
}

/* ============================================================================
 * 2. Social Account, Handle & Link Blocker
 * ============================================================================ */

const SOCIAL_RAW_PATTERNS: readonly RegExp[] = [
  // Direct @handles & emails
  /(?:^|\s)@[a-z0-9._-]{2,}/i,
  /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i,
  /\b(at\s+the\s+rate|অ্যাট)\b/i,

  // URLs, domains & shortlinks
  /https?:\/\//i,
  /\bwww\./i,
  /\b[a-z0-9-]+\.(com|me|gg|net|org|io|bd|xyz|app|link|ly)\b/i,

  // Platform names (English + Banglish + Bangla)
  /\b(facebook|fbook|fb|messenger|instagram|insta|ig|snapchat|snap|whatsapp|wapp|wp|telegram|tg|discord|tiktok|imo|linkedin|viber|wechat)\b/i,
  /(ফেসবুক|ফেইসবুক|এফবি|মেসেঞ্জার|ইনস্টাগ্রাম|ইনস্টা|ইন্সটা|স্ন্যাপচ্যাট|স্ন্যাপ|হোয়াটসঅ্যাপ|হোয়াটসঅ্যাপ|টেলিগ্রাম|ডিসকর্ড|টিকটক)/,
  /(?:^|[\s.,!?()'"-])ইমো(?=$|[\s.,!?()'"-])/,

  // Contextual off-platform contact-sharing phrases
  /\b(add|dm|pm|inbox|knock|ping|text|find|search)\s+me\b/i,
  /\bmy\s+(id|user|username|handle|acc|account|link|num|number|profile)\b/i,
  /\bdrop\s+your\s+(id|insta|fb|snap|num|number)\b/i,
  /\b(id|number|num|link|insta|fb|wp|tg|snap)\s*(dao|de|den|dio|diba|pathao)\b/i,
  /\b(inbox|knock|add|dm|search)\s*(koro|kor|koren|dio|dao)\b/i,
  /(আইডি|নাম্বার|নম্বর|লিংক|ইউজারনেম)\s*(দাও|দেন|দে|দিও|পাঠাও)/,
  /(ইনবক্স|নক|অ্যাড|সার্চ)\s*(করো|কর|করেন|দাও|দিও)/,
];

const OBFUSCATED_SOCIAL_TOKENS = [
  'facebook',
  'fbook',
  'messenger',
  'instagram',
  'insta',
  'snapchat',
  'whatsapp',
  'telegram',
  'discord',
  'tiktok',
  'fbcom',
  'fbme',
  'mme',
  'wame',
  'tme',
  'discordgg',
  'ফেসবুক',
  'ফেইসবুক',
  'মেসেঞ্জার',
  'ইনস্টাগ্রাম',
  'ইনস্টা',
  'ইন্সটা',
  'স্ন্যাপচ্যাট',
  'হোয়াটসঅ্যাপ',
  'হোয়াটসঅ্যাপ',
  'টেলিগ্রাম',
  'ডিসকর্ড',
  'টিকটক',
];

export function detectSocialMedia(raw: string): boolean {
  const cleaned = raw
    .normalize('NFKC')
    .replace(/[\u200B-\u200F\u202A-\u202E\uFEFF]/g, '');

  for (const pattern of SOCIAL_RAW_PATTERNS) {
    if (pattern.test(cleaned)) {
      return true;
    }
  }

  // Catch obfuscated platform words like "i.n.s.t.a", "f_a_c_e_b_o_o_k", "w a . m e", "ফে.স.বু.ক"
  const deobfuscated = cleaned
    .toLowerCase()
    .replace(/([^\s])[._\-*+|/\\]+(?=[^\s])/g, '$1')
    .replace(/\b([a-z\u0980-\u09FF])(?:\s+([a-z\u0980-\u09FF])){2,}\b/g, (m) =>
      m.replace(/\s+/g, '')
    );

  const tokens = deobfuscated.split(/[^\p{L}\p{M}\p{N}]+/u).filter(Boolean);
  for (const tok of tokens) {
    const squashed = tok.replace(/(.)\1+/gu, '$1');
    for (const target of OBFUSCATED_SOCIAL_TOKENS) {
      const targetSquashed = target.replace(/(.)\1+/gu, '$1');
      if (tok === target || squashed === targetSquashed) {
        return true;
      }
    }
  }

  // Explicitly catch spaced shortlinks like "t . m e" or "w a . m e" or "m . m e"
  const compactAscii = cleaned.toLowerCase().replace(/[^a-z.]/g, '');
  if (/(?:^|\.)(m\.me|wa\.me|t\.me|fb\.me|fb\.com|discord\.gg|instagr\.am)/.test(compactAscii)) {
    return true;
  }

  return false;
}

/* ============================================================================
 * 3. Bangla + Banglish + English Profanity Engine (Normalized 2-Tier Matching)
 * ============================================================================ */

/** Campus & Bangla conversational safe words immune to false-positive substring hits */
const SAFE_WORD_ALLOWLIST = new Set<string>([
  'bhalo',
  'valo',
  'balobasha',
  'bhalobasha',
  'balish',
  'balti',
  'global',
  'football',
  'ball',
  'balcony',
  'balance',
  'class',
  'classic',
  'assignment',
  'pass',
  'assemble',
  'analysis',
  'butex',
  'fabric',
  'yarn',
  'spinning',
  'weaving',
  'dyeing',
  'apparel',
  'textile',
  'hello',
  'good',
  'gud',
  'assalamualaikum',
  'assalamu',
  'asalamu',
  'alaikum',
  'waalaikum',
  'salam',
  'ভালো',
  'ভাল',
  'ভালোবাসা',
  'বালিশ',
  'বালতি',
]);

/**
 * Tier 1 — Mild profanity / vulgar slang (normalized forms: lowercase, repeats collapsed).
 * Triggers: Block message + Bengali warning; 3rd strike auto-ban.
 */
const TIER1_MILD_TOKENS = new Set<string>([
  // Banglish mild profanity / curses (normalized with repeats collapsed)
  'bal',
  'abal',
  'shala',
  'sala',
  'shalar',
  'salar',
  'harami',
  'haramjada',
  'haramzada',
  'kuta',
  'kutar',
  'kutaer',
  'bokachoda',
  'bokacoda',
  'choda',
  'coda',
  'chodna',
  'codna',
  'chudi',
  'cudi',
  'khanki',
  'kanki',
  'magi',
  'magir',
  'bara',
  'bhoda',
  'boda',
  'chut',
  'chutiya',
  'cutiya',
  'fokini',
  'bainchod',
  'baincod',
  'behenchod',
  'madarchod',
  'madarcod',
  'maderchod',
  'bsdk',
  // Bangla script mild profanity (phonetically folded: শ/ষ->স, ড়->র, ী->ই, ূ->উ, repeats collapsed)
  'বাল',
  'আবাল',
  'সালা',
  'সালার',
  'হারামি',
  'হারামজাদা',
  'কুত্তা',
  'কুতা',
  'বোকচোদা',
  'বোকচদা',
  'চোদা',
  'চদনা',
  'চুদি',
  'খানকি',
  'মাগি',
  'মাগির',
  'বারা',
  'ভোদা',
  'চুতিয়া',
  'মাদারচোদ',
  'বাইনচোদ',
  // English mild profanity (repeats collapsed)
  'fuk',
  'fuck',
  'fck',
  'fking',
  'fucking',
  'shit',
  'sht',
  'bitch',
  'btch',
  'ashole',
  'bastard',
  'dick',
  'dik',
  'pussy',
  'pusy',
  'cock',
  'cok',
  'slut',
  'whore',
  'wtf',
  'stfu',
  'mf',
  'motherfucker',
  'motherfuker',
]);

/**
 * Tier 2 — Severe harassment, non-consensual sexual abuse, threats & extreme slurs.
 * Triggers: Immediate disconnect + instant permanent device ban via /api/ban/trigger.
 */
const TIER2_SEVERE_PATTERNS: readonly RegExp[] = [
  /\b(rape|rapist|raping|dhorshon|dorshon|ধর্ষণ|ধর্ষন)\b/i,
  /\b(nudes?|send\s*nudes?|nude\s*pic|sex\s*chat|cybersex|sext|horny\s*chat)\b/i,
  /(নুড|ন্যুড|সেক্স\s*চ্যাট|ধর্ষণ\s*করব|খুন\s*করব|মেরে\s*ফেলব|এসিড\s*মারব)/,
  /\b(kill\s*your?self|kys|go\s*die|i\s*will\s*kill\s*you|acid\s*throw|blackmail|doxx?)\b/i,
  /\b(niger|nigger|fagot|faggot|retard)\b/i,
  /(খানকি\s*মাগি|তোর\s*(?:মা|বোন)[\s\S]{0,18}(?:চুদ|চোদ|মাগি|খানকি|বেশ্যা|রেন্ডি)|রেন্ডি|বেশ্যা|বেস্যা)/,
  /\b(tor\s*ma|tor\s*bon).*(chud|cud|chod|cod|magi|khanki)\b/i,
];

export function normalizeForModeration(raw: string): {
  normalizedText: string;
  tokens: string[];
  compactAlpha: string;
} {
  // 1. Unicode NFKC + strip zero-width & bidi control chars + lowercase
  let s = raw
    .normalize('NFKC')
    .replace(/[\u200B-\u200F\u202A-\u202E\uFEFF]/g, '')
    .toLowerCase();

  // 2. Leetspeak / symbol folding (only on Latin-context symbols)
  s = s
    .replace(/@/g, 'a')
    .replace(/4/g, 'a')
    .replace(/\$/g, 's')
    .replace(/5/g, 's')
    .replace(/0/g, 'o')
    .replace(/[1!]/g, 'i')
    .replace(/3/g, 'e')
    .replace(/\+/g, 't');

  // 3. Bangla phonetic equivalence folding
  s = s
    .replace(/ঁ/g, '')
    .replace(/[ড়ঢ়]/g, 'র')
    .replace(/য়/g, 'য়')
    .replace(/ণ/g, 'ন')
    .replace(/[শষ]/g, 'স')
    .replace(/ী/g, 'ই')
    .replace(/ূ/g, 'উ');

  // 4. Strip intra-word punctuation/dots/symbols (b.a.l -> bal, f*u*c*k -> fuck)
  const strippedIntra = s.replace(/([^\s])[._\-*+|~`'"/\\]+(?=[^\s])/g, '$1');

  // 5. Collapse single-character spaced sequences ("b a l" -> "bal", "f u c k" -> "fuck")
  const joinedSingles = strippedIntra.replace(
    /(?:^|\s)([a-z\u0980-\u09FF])(?:\s+([a-z\u0980-\u09FF])){2,}(?=\s|$)/g,
    (match) => ' ' + match.replace(/\s+/g, '')
  );

  // 6. Collapse repeated letters (baaaal -> bal, fuuuuck -> fuck)
  const squashed = joinedSingles.replace(/(.)\1+/gu, '$1');

  const tokens = squashed
    .split(/[^\p{L}\p{M}\p{N}]+/u)
    .filter(Boolean);

  return {
    normalizedText: squashed.trim(),
    tokens,
    compactAlpha: squashed.replace(/[^\p{L}\p{M}]+/gu, ''),
  };
}

export function detectProfanity(raw: string): 'none' | 'mild' | 'severe' {
  const { normalizedText, tokens } = normalizeForModeration(raw);

  // Check Tier 2 (severe abuse/harassment/slurs) first on both raw & normalized forms
  for (const pattern of TIER2_SEVERE_PATTERNS) {
    if (pattern.test(raw) || pattern.test(normalizedText)) {
      return 'severe';
    }
  }

  // Check Tier 1 (mild profanity) against normalized word tokens with Safe-Word Allowlist
  for (const tok of tokens) {
    if (SAFE_WORD_ALLOWLIST.has(tok)) continue;
    if (TIER1_MILD_TOKENS.has(tok)) {
      return 'mild';
    }
  }

  return 'none';
}

/* ============================================================================
 * 4. Unified Security Inspection Entry Point
 * ============================================================================ */

export function inspectMessage(
  rawText: string,
  options: SecurityCheckOptions = {}
): SecurityCheckResult {
  const now = options.now ?? Date.now();
  const minInterval = options.minIntervalMs ?? MIN_MESSAGE_INTERVAL_MS;
  const trimmed = rawText.trim();

  if (trimmed.length === 0) {
    return { allowed: false, reason: 'empty', severity: 'none' };
  }

  // Rate limit: Max 1 message per second
  if (typeof options.lastSentAt === 'number' && options.lastSentAt > 0) {
    if (now - options.lastSentAt < minInterval) {
      return {
        allowed: false,
        reason: 'rate_limited',
        severity: 'none',
        warningBn: 'অনুগ্রহ করে একটু ধীরে পাঠান (প্রতি সেকেন্ডে সর্বোচ্চ ১টি বার্তা)।',
      };
    }
  }

  // Duplicate flood guard (3 identical consecutive messages)
  if (options.recentMessages && options.recentMessages.length >= 2) {
    const normalizedCandidate = trimmed.toLowerCase();
    const lastTwo = options.recentMessages.slice(-2).map((m) => m.trim().toLowerCase());
    if (lastTwo[0] === normalizedCandidate && lastTwo[1] === normalizedCandidate) {
      return {
        allowed: false,
        reason: 'duplicate',
        severity: 'none',
        warningBn: 'একই বার্তা বারবার পাঠাবেন না।',
      };
    }
  }

  // Profanity & Severe Harassment check (prioritize severe abuse first!)
  const profanityLevel = detectProfanity(trimmed);
  if (profanityLevel === 'severe') {
    return {
      allowed: false,
      reason: 'severe_abuse',
      severity: 'severe',
      warningBn:
        'গুরুতর অশালীন আচরণ বা হয়রানির কারণে আপনার সংযোগ বিচ্ছিন্ন করে ডিভাইসটি ২৪ ঘণ্টার জন্য ব্লক করা হয়েছে।',
    };
  }

  if (profanityLevel === 'mild') {
    return {
      allowed: false,
      reason: 'mild_profanity',
      severity: 'mild',
      warningBn:
        'সতর্কবার্তা: অনুগ্রহ করে শালীন ভাষা ব্যবহার করুন। ৪র্থ বার নিয়ম ভাঙলে ডিভাইস ১২–২৪ ঘণ্টার জন্য ব্লক হবে।',
    };
  }

  // Phone number blocker
  if (detectPhoneNumber(trimmed, options.recentMessages)) {
    return {
      allowed: false,
      reason: 'phone',
      severity: 'none',
      warningBn:
        'নিরাপত্তার স্বার্থে চ্যাটে কোনো ফোন নম্বর বা সংখ্যায় লেখা নম্বর শেয়ার করা নিষিদ্ধ।',
    };
  }

  // Social media & handle blocker
  if (detectSocialMedia(trimmed)) {
    return {
      allowed: false,
      reason: 'social',
      severity: 'none',
      warningBn:
        'নিরাপত্তার স্বার্থে ফেসবুক, ইনস্টাগ্রাম, হোয়াটসঅ্যাপ, টেলিগ্রাম বা কোনো আইডি/লিংক শেয়ার করা যাবে না।',
    };
  }

  return { allowed: true, severity: 'none' };
}
