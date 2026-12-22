import crypto from 'node:crypto';

if (typeof window !== 'undefined') {
  throw new Error('server/banCrypto.ts must NEVER be imported in browser code.');
}

export type BanType = 'none' | 'temp_24h' | 'permanent';

export interface DeviceBanStatus {
  isBanned: boolean;
  banType: BanType;
  banReason: string | null;
  bannedUntil: string | null;
  strikeCount: number;
}

const HASH_HEX_REGEX = /^[0-9a-f]{64}$/;
const DEV_FALLBACK_SALT = 'butex-chat-local-dev-salt-do-not-use-in-production';

export function isValidDeviceHash(hash: unknown): hash is string {
  return typeof hash === 'string' && HASH_HEX_REGEX.test(hash);
}

export function isValidVisitorId(visitorId: unknown): visitorId is string {
  return (
    typeof visitorId === 'string' &&
    visitorId.trim().length >= 8 &&
    visitorId.trim().length <= 128
  );
}

/**
 * Extracts client IP from standard Vercel/reverse-proxy headers.
 * Raw IPs are NEVER stored or logged — used solely as ephemeral input to SHA-256.
 */
export function extractClientIp(req: Request): string {
  const headers = req.headers;
  const vercelFwd = headers.get('x-vercel-forwarded-for');
  if (vercelFwd) return vercelFwd.split(',')[0].trim();

  const forwarded = headers.get('x-forwarded-for');
  if (forwarded) return forwarded.split(',')[0].trim();

  const cfIp = headers.get('cf-connecting-ip');
  if (cfIp) return cfIp.trim();

  const realIp = headers.get('x-real-ip');
  if (realIp) return realIp.trim();

  return '127.0.0.1';
}

/**
 * Normalizes IPv4 and IPv6 addresses:
 * - Unwraps IPv4-mapped IPv6 (::ffff:1.2.3.4 -> 1.2.3.4)
 * - Normalizes IPv6 to its /64 subnet prefix to prevent trivial carrier interface-ID rotation
 */
export function normalizeIp(rawIp: string): string {
  const trimmed = rawIp.trim().toLowerCase();
  if (trimmed.startsWith('::ffff:')) {
    return trimmed.slice(7);
  }
  if (trimmed === '::1') {
    return '127.0.0.1';
  }
  if (trimmed.includes(':')) {
    const clean = trimmed.split('%')[0];
    const parts = clean.split(':').filter((p, idx, arr) => !(p === '' && idx === arr.length - 1));
    // Expand :: shorthand safely to derive consistent /64 prefix
    const emptyIdx = clean.indexOf('::');
    if (emptyIdx !== -1) {
      const left = clean.slice(0, emptyIdx).split(':').filter(Boolean);
      const right = clean.slice(emptyIdx + 2).split(':').filter(Boolean);
      const missing = Math.max(0, 8 - (left.length + right.length));
      const full = [...left, ...Array<string>(missing).fill('0'), ...right];
      return full
        .slice(0, 4)
        .map((h) => h.padStart(4, '0'))
        .join(':');
    }
    return parts
      .slice(0, 4)
      .map((h) => h.padStart(4, '0'))
      .join(':');
  }
  return trimmed;
}

/**
 * Computes salted SHA-256 hash combining FingerprintJS visitorId + normalized server-side IP + BAN_HASH_SALT.
 */
export function computeDeviceHash(visitorId: string, rawIp: string): string {
  const salt = process.env.BAN_HASH_SALT?.trim();
  if (!salt) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('BAN_HASH_SALT environment variable is required in production.');
    }
  }
  const activeSalt = salt || DEV_FALLBACK_SALT;
  const normalizedIp = normalizeIp(rawIp);

  return crypto
    .createHash('sha256')
    .update(`${visitorId.trim()}:${normalizedIp}:${activeSalt}`, 'utf8')
    .digest('hex');
}

/* ============================================================================
 * Local Development In-Memory Fallback (used ONLY when Supabase env vars are unset)
 * ============================================================================ */
interface LocalBanRecord {
  banType: BanType;
  banReason: string | null;
  strikeCount: number;
  banCount: number;
  reporterHashes: Set<string>;
  lastReportAt: number | null;
  bannedUntil: number | null;
}

const globalForLocalBans = globalThis as typeof globalThis & {
  __butexLocalBanStore?: Map<string, LocalBanRecord>;
};

const localBanStore: Map<string, LocalBanRecord> =
  globalForLocalBans.__butexLocalBanStore ?? new Map<string, LocalBanRecord>();
globalForLocalBans.__butexLocalBanStore = localBanStore;

const TWENTY_FOUR_HOURS_MS = 24 * 60 * 60 * 1000;

export function localCheckBan(deviceHash: string): DeviceBanStatus {
  const rec = localBanStore.get(deviceHash);
  if (!rec) {
    return { isBanned: false, banType: 'none', banReason: null, bannedUntil: null, strikeCount: 0 };
  }

  if (rec.banType === 'temp_24h' && rec.bannedUntil && rec.bannedUntil <= Date.now()) {
    rec.banType = 'none';
    rec.banReason = null;
    rec.bannedUntil = null;
    rec.strikeCount = 0;
    rec.reporterHashes.clear();
  }

  return {
    isBanned: rec.banType !== 'none',
    banType: rec.banType,
    banReason: rec.banReason,
    bannedUntil: rec.bannedUntil ? new Date(rec.bannedUntil).toISOString() : null,
    strikeCount: rec.strikeCount,
  };
}

export function localRecordStrike(
  deviceHash: string,
  severity: 'mild' | 'severe'
): DeviceBanStatus {
  const existing = localBanStore.get(deviceHash) ?? {
    banType: 'none' as BanType,
    banReason: null,
    strikeCount: 0,
    banCount: 0,
    reporterHashes: new Set<string>(),
    lastReportAt: null,
    bannedUntil: null,
  };

  if (severity === 'severe') {
    existing.banType = 'permanent';
    existing.banReason = 'severe_harassment';
    existing.strikeCount = Math.max(existing.strikeCount + 1, 3);
    existing.banCount += 1;
    existing.bannedUntil = null;
  } else {
    if (existing.banType === 'temp_24h' && existing.bannedUntil && existing.bannedUntil <= Date.now()) {
      existing.banType = 'none';
      existing.strikeCount = 0;
      existing.bannedUntil = null;
    }
    existing.strikeCount += 1;
    if (existing.banType !== 'permanent' && existing.strikeCount >= 3) {
      if (existing.banCount >= 1) {
        existing.banType = 'permanent';
        existing.bannedUntil = null;
      } else {
        existing.banType = 'temp_24h';
        existing.bannedUntil = Date.now() + TWENTY_FOUR_HOURS_MS;
      }
      existing.banReason = 'mild_profanity_3_strikes';
      existing.banCount += 1;
    }
  }

  localBanStore.set(deviceHash, existing);
  return localCheckBan(deviceHash);
}

export function localRecordReport(
  targetHash: string,
  reporterHash: string
): { isBanned: boolean; banType: BanType; bannedUntil: string | null; uniqueReports: number } {
  const now = Date.now();
  const existing = localBanStore.get(targetHash) ?? {
    banType: 'none' as BanType,
    banReason: null,
    strikeCount: 0,
    banCount: 0,
    reporterHashes: new Set<string>(),
    lastReportAt: null,
    bannedUntil: null,
  };

  if (!existing.lastReportAt || now - existing.lastReportAt > TWENTY_FOUR_HOURS_MS) {
    existing.reporterHashes.clear();
  }
  existing.reporterHashes.add(reporterHash);
  existing.lastReportAt = now;

  if (existing.reporterHashes.size >= 3 && existing.banType === 'none') {
    if (existing.banCount >= 2) {
      existing.banType = 'permanent';
      existing.bannedUntil = null;
    } else {
      existing.banType = 'temp_24h';
      existing.bannedUntil = now + TWENTY_FOUR_HOURS_MS;
    }
    existing.banReason = 'community_reports_3x';
    existing.banCount += 1;
  }

  localBanStore.set(targetHash, existing);
  return {
    isBanned: existing.banType !== 'none',
    banType: existing.banType,
    bannedUntil: existing.bannedUntil ? new Date(existing.bannedUntil).toISOString() : null,
    uniqueReports: existing.reporterHashes.size,
  };
}
