import { NextResponse } from 'next/server';
import {
  computeDeviceHash,
  extractClientIp,
  isValidVisitorId,
  localRecordStrike,
  type BanType,
  type DeviceBanStatus,
} from '@/lib/server/banCrypto';
import { getSupabaseAdminClient } from '@/lib/supabase/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

interface StrikeBanRow {
  is_banned: boolean;
  ban_type: BanType;
  ban_reason: string | null;
  banned_until: string | null;
  strike_count: number;
}

export async function POST(req: Request) {
  try {
    const body = (await req.json().catch(() => null)) as {
      visitorId?: unknown;
      severity?: unknown;
    } | null;

    if (!body || !isValidVisitorId(body.visitorId)) {
      return NextResponse.json(
        { error: 'অবৈধ ডিভাইস পরিচয়পত্র।' },
        { status: 400 }
      );
    }

    const severity = body.severity === 'severe' ? 'severe' : body.severity === 'mild' ? 'mild' : null;
    if (!severity) {
      return NextResponse.json(
        { error: 'অবৈধ সীমাবদ্ধতার ধরন।' },
        { status: 400 }
      );
    }

    // Recompute salted SHA-256 device hash strictly on the server (visitorId + IP + BAN_HASH_SALT)
    const clientIp = extractClientIp(req);
    const deviceHash = computeDeviceHash(body.visitorId, clientIp);

    const supabase = getSupabaseAdminClient();
    let status: DeviceBanStatus;

    if (supabase) {
      const { data, error } = await supabase.rpc('record_moderation_strike', {
        p_device_hash: deviceHash,
        p_severity: severity,
      });

      if (error) {
        console.error('[api/ban/trigger] Supabase RPC error:', error.message);
        return NextResponse.json(
          { error: 'নীতিমালা রেকর্ড করা যায়নি।' },
          { status: 500 }
        );
      }

      const row = (Array.isArray(data) ? data[0] : data) as StrikeBanRow | undefined;
      status = row
        ? {
            isBanned: Boolean(row.is_banned),
            banType: row.ban_type ?? 'none',
            banReason: row.ban_reason ?? null,
            bannedUntil: row.banned_until ?? null,
            strikeCount: Number(row.strike_count ?? 0),
          }
        : {
            isBanned: severity === 'severe',
            banType: severity === 'severe' ? 'temp_24h' : 'none',
            banReason: severity === 'severe' ? 'severe_harassment' : null,
            bannedUntil:
              severity === 'severe'
                ? new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString()
                : null,
            strikeCount: severity === 'severe' ? 4 : 1,
          };
    } else {
      status = localRecordStrike(deviceHash, severity);
    }

    return NextResponse.json({
      ...status,
      deviceHash,
    });
  } catch (err) {
    console.error('[api/ban/trigger] Unexpected error:', err);
    return NextResponse.json(
      { error: 'সার্ভার ত্রুটি ঘটেছে।' },
      { status: 500 }
    );
  }
}
