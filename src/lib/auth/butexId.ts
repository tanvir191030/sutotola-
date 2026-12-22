import { toAsciiDigits, toBengaliDigits } from '@/lib/i18n/bn';

/**
 * Strict 11-digit BUTEX Student ID format validator.
 *
 * Structure: YYYY FF DD RRR (11 digits total)
 * - YYYY (4 digits): Valid admission batch year (2014–2026 -> 40th–52nd BUTEX batches)
 * - FF   (2 digits): Faculty / Program code (11–15)
 * - DD   (2 digits): Department code (01–12)
 * - RRR  (3 digits): Department roll range (001–150)
 *
 * The ID is strictly validated in-memory on the client and NEVER persisted to any database or storage.
 */
export const BUTEX_STUDENT_ID_REGEX =
  /^(20(?:1[4-9]|2[0-6]))(1[1-5])(0[1-9]|1[0-2])(00[1-9]|0[1-9]\d|1[0-4]\d|150)$/;

const DEPARTMENT_NAMES_BN: Record<string, string> = {
  '01': 'ইয়ার্ন ইঞ্জিনিয়ারিং (YE)',
  '02': 'ফ্যাব্রিক ইঞ্জিনিয়ারিং (FE)',
  '03': 'ওয়েট প্রসেস ইঞ্জিনিয়ারিং (WPE)',
  '04': 'অ্যাপারেল ইঞ্জিনিয়ারিং (AE)',
  '05': 'টেক্সটাইল ইঞ্জিনিয়ারিং ম্যানেজমেন্ট (TEM)',
  '06': 'টেক্সটাইল ফ্যাশন অ্যান্ড ডিজাইন (TFD)',
  '07': 'টেক্সটাইল মেশিনারি ডিজাইন (TMDM)',
  '08': 'ইন্ডাস্ট্রিয়াল অ্যান্ড প্রোডাকশন (IPE)',
  '09': 'ডাইজ অ্যান্ড কেমিক্যাল ইঞ্জিনিয়ারিং (DCE)',
  '10': 'এনভায়রনমেন্টাল সায়েন্স অ্যান্ড ইঞ্জিনিয়ারিং (ESE)',
  '11': 'টেক্সটাইল ম্যাটেরিয়ালস ইঞ্জিনিয়ারিং (TME)',
  '12': 'সায়েন্স অ্যান্ড ইঞ্জিনিয়ারিং বিভাগ',
};

export interface ButexIdValidationResult {
  valid: boolean;
  normalized: string;
  error?: string;
  batchLabel?: string;
  departmentLabel?: string;
}

export function sanitizeStudentIdInput(raw: string): string {
  // Accept both English (0-9) and Bengali (০-৯) digits, strip non-digits, cap at 11
  return toAsciiDigits(raw).replace(/\D/g, '').slice(0, 11);
}

export function validateButexStudentId(raw: string): ButexIdValidationResult {
  const normalized = sanitizeStudentIdInput(raw);

  if (normalized.length === 0) {
    return {
      valid: false,
      normalized,
      error: 'অনুগ্রহ করে আপনার ১১ সংখ্যার BUTEX স্টুডেন্ট আইডি লিখুন।',
    };
  }

  if (normalized.length !== 11) {
    return {
      valid: false,
      normalized,
      error: `স্টুডেন্ট আইডি ঠিক ১১ সংখ্যার হতে হবে (আপনি ${toBengaliDigits(normalized.length)} সংখ্যা লিখেছেন)।`,
    };
  }

  const year = Number(normalized.slice(0, 4));
  const faculty = Number(normalized.slice(4, 6));
  const deptCode = normalized.slice(6, 8);
  const deptNum = Number(deptCode);
  const roll = Number(normalized.slice(8, 11));

  if (year < 2014 || year > 2026) {
    return {
      valid: false,
      normalized,
      error: 'ব্যাচ বছর সঠিক নয় (২০১৪ থেকে ২০২৬-এর মধ্যে হতে হবে)।',
    };
  }

  if (faculty < 11 || faculty > 15) {
    return {
      valid: false,
      normalized,
      error: 'ফ্যাকাল্টি কোড সঠিক নয় (১১ থেকে ১৫-এর মধ্যে হতে হবে)।',
    };
  }

  if (deptNum < 1 || deptNum > 12) {
    return {
      valid: false,
      normalized,
      error: 'বিভাগের কোড সঠিক নয় (০১ থেকে ১২-এর মধ্যে হতে হবে)।',
    };
  }

  if (roll < 1 || roll > 150) {
    return {
      valid: false,
      normalized,
      error: 'রোল নম্বর সঠিক সীমার মধ্যে নয় (০০১ থেকে ১৫০)।',
    };
  }

  if (!BUTEX_STUDENT_ID_REGEX.test(normalized)) {
    return {
      valid: false,
      normalized,
      error: 'সঠিক ১১ সংখ্যার BUTEX স্টুডেন্ট আইডি ফরম্যাট নয়।',
    };
  }

  const batchNumber = year - 1974;
  return {
    valid: true,
    normalized,
    batchLabel: `${toBengaliDigits(batchNumber)}তম ব্যাচ`,
    departmentLabel: DEPARTMENT_NAMES_BN[deptCode] ?? 'টেক্সটাইল অনুষদ',
  };
}
