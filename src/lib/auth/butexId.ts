import { toAsciiDigits, toBengaliDigits } from '@/lib/i18n/bn';

/**
 * Flexible BUTEX Student ID validator supporting all real BUTEX ID formats across batches:
 * - 11-digit 2-digit-year format (e.g. `22010501080` -> 2022 batch)
 * - 11-digit 4-digit-year format (e.g. `20221101045` -> 2022 batch)
 * - 8 to 12-digit campus/program formats across older & newer batches
 *
 * The ID is strictly validated in-memory and NEVER persisted to any database or storage.
 */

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

const TRIVIAL_SEQUENCES = ['012345678901', '123456789012', '987654321098'];

export interface ButexIdValidationResult {
  valid: boolean;
  normalized: string;
  error?: string;
  batchLabel?: string;
  departmentLabel?: string;
}

export function sanitizeStudentIdInput(raw: string): string {
  // Accept both English (0-9) and Bengali (০-৯) digits, strip non-digits, cap at 12
  return toAsciiDigits(raw).replace(/\D/g, '').slice(0, 12);
}

function isTrivialFakeId(digits: string): boolean {
  // Reject all identical digits (e.g. 00000000000, 11111111111)
  if (/^(\d)\1+$/.test(digits)) return true;
  // Reject obvious ascending/descending keyboard sequences
  if (TRIVIAL_SEQUENCES.some((seq) => seq.includes(digits))) return true;
  return false;
}

export function validateButexStudentId(raw: string): ButexIdValidationResult {
  const normalized = sanitizeStudentIdInput(raw);

  if (normalized.length === 0) {
    return {
      valid: false,
      normalized,
      error: 'অনুগ্রহ করে আপনার BUTEX স্টুডেন্ট আইডি লিখুন।',
    };
  }

  if (normalized.length < 8 || normalized.length > 12) {
    return {
      valid: false,
      normalized,
      error: `স্টুডেন্ট আইডি ৮ থেকে ১২ সংখ্যার মধ্যে হতে হবে (আপনি ${toBengaliDigits(normalized.length)} সংখ্যা লিখেছেন)।`,
    };
  }

  if (isTrivialFakeId(normalized)) {
    return {
      valid: false,
      normalized,
      error: 'সঠিক BUTEX স্টুডেন্ট আইডি লিখুন।',
    };
  }

  // Try extracting friendly batch / department info without rejecting valid variant formats
  let detectedYear: number | null = null;
  let deptCode: string | null = null;

  // Pattern A: 4-digit admission year prefix (e.g. 20221101045)
  const prefix4 = Number(normalized.slice(0, 4));
  if (prefix4 >= 2010 && prefix4 <= 2028) {
    detectedYear = prefix4;
    if (normalized.length >= 8) {
      const candidateDept = normalized.slice(6, 8);
      if (DEPARTMENT_NAMES_BN[candidateDept]) {
        deptCode = candidateDept;
      }
    }
  } else {
    // Pattern B: 2-digit admission year prefix (e.g. 22010501080 -> 2022)
    const prefix2 = Number(normalized.slice(0, 2));
    if (prefix2 >= 10 && prefix2 <= 28) {
      detectedYear = 2000 + prefix2;
      if (normalized.length >= 6) {
        const candidateDept = normalized.slice(4, 6);
        if (DEPARTMENT_NAMES_BN[candidateDept]) {
          deptCode = candidateDept;
        }
      }
    }
  }

  const batchLabel =
    detectedYear !== null && detectedYear >= 2012 && detectedYear <= 2028
      ? `${toBengaliDigits(detectedYear - 1974)}তম ব্যাচ`
      : 'BUTEX স্টুডেন্ট';

  return {
    valid: true,
    normalized,
    batchLabel,
    departmentLabel: (deptCode && DEPARTMENT_NAMES_BN[deptCode]) || 'ভেরিফায়েড আইডি',
  };
}
