export type ChatBackgroundId =
  | 'shadharon'
  | 'butex_math'
  | 'godhuli_bikel'
  | 'campus_night'
  | 'brishti_sondha'
  | 'textile_doodle';

export const CHAT_BG_STORAGE_KEY = 'sutotola_chat_bg_v1';
export const DEFAULT_CHAT_BG: ChatBackgroundId = 'butex_math';

export interface ChatBackgroundPreset {
  id: ChatBackgroundId;
  title: string;
  /** Outgoing message bubble accent color paired harmoniously with this wallpaper */
  accentDay: string;
  accentNight: string;
  paperDay: string;
  paperNight: string;
}

export const CHAT_BACKGROUNDS: readonly ChatBackgroundPreset[] = [
  {
    id: 'shadharon',
    title: 'সাধারণ',
    accentDay: '#1d6b4a',
    accentNight: '#22795a',
    paperDay: '#f6f8f7',
    paperNight: '#101614',
  },
  {
    id: 'butex_math',
    title: 'বুটেক্স মাঠ',
    accentDay: '#1d6b4a',
    accentNight: '#22795a',
    paperDay: '#f2f7f5',
    paperNight: '#0f171b',
  },
  {
    id: 'godhuli_bikel',
    title: 'গোধূলি বিকেল',
    accentDay: '#b0431c',
    accentNight: '#c2542d',
    paperDay: '#fbf3eb',
    paperNight: '#1b1414',
  },
  {
    id: 'campus_night',
    title: 'ক্যাম্পাস রাত',
    accentDay: '#1a6494',
    accentNight: '#2579b0',
    paperDay: '#edf4f9',
    paperNight: '#0d1526',
  },
  {
    id: 'brishti_sondha',
    title: 'বৃষ্টিভেজা সন্ধ্যা',
    accentDay: '#46589b',
    accentNight: '#586db8',
    paperDay: '#eff2f8',
    paperNight: '#0d172a',
  },
  {
    id: 'textile_doodle',
    title: 'টেক্সটাইল ডুডল',
    accentDay: '#9f3a2b',
    accentNight: '#b84b3a',
    paperDay: '#faf4ee',
    paperNight: '#15141c',
  },
] as const;

const VALID_IDS = new Set<string>(CHAT_BACKGROUNDS.map((b) => b.id));

export function isValidChatBackgroundId(id: unknown): id is ChatBackgroundId {
  return typeof id === 'string' && VALID_IDS.has(id);
}

export function getChatBackgroundPreset(id: ChatBackgroundId): ChatBackgroundPreset {
  return CHAT_BACKGROUNDS.find((b) => b.id === id) ?? CHAT_BACKGROUNDS[1];
}

export function readSavedChatBackground(): ChatBackgroundId {
  if (typeof window === 'undefined') return DEFAULT_CHAT_BG;
  try {
    const raw = window.localStorage.getItem(CHAT_BG_STORAGE_KEY);
    if (raw && VALID_IDS.has(raw)) {
      return raw as ChatBackgroundId;
    }
  } catch {
    // Ignore storage access errors
  }
  return DEFAULT_CHAT_BG;
}

export function saveChatBackground(id: ChatBackgroundId): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(CHAT_BG_STORAGE_KEY, id);
  } catch {
    // Ignore storage errors
  }
}
