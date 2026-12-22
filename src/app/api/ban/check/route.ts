import { NextResponse } from 'next/server';
import {
  computeDeviceHash,
  extractClientIp,
  isValidVisitorId,
  localCheckBan,
  type BanType,
  type DeviceBanStatus,
} from '@/lib/server/banCrypto';
import { getSupabaseAdminClient } from '@/lib/supabase/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

interface CheckBanRow {
  is_banned: boolean;
  ban_type: BanType;
  ban_reason: string | null;
  banned_until: string | null;
  strike_count: number;
}

export async function POST(req: Request) {
  try {
    const body = (await req.json().catch(() => null)) as { visitorId?: unknown } | null;
    if (!body || !isValidVisitorId(body.visitorId)) {
      return NextResponse.json(
        { error: 'অবৈধ ডিভাইস পরিচয়পত্র।' },
        { status: 400 }
      );
    }

    const clientIp = extractClientIp(req);
    const deviceHash = computeDeviceHash(body.visitorId, clientIp);

    const supabase = getSupabaseAdminClient();
    let status: DeviceBanStatus;

    if (supabase) {
      const { data, error } = await supabase.rpc('check_device_ban', {
        p_device_hash: deviceHash,
      });

      if (error) {
        console.error('[api/ban/check] Supabase RPC error:', error.message);
        return NextResponse.json(
          { error: 'ডিভাইস যাচাই করা যায়নি। একটু পর আবার চেষ্টা করুন।' },
          { status: 500 }
        );
      }

      const row = (Array.isArray(data) ? data[0] : data) as CheckBanRow | undefined;
      status = row
        ? {
            isBanned: Boolean(row.is_banned),
            banType: row.ban_type ?? 'none',
            banReason: row.ban_reason ?? null,
            bannedUntil: row.banned_until ?? null,
            strikeCount: Number(row.strike_count ?? 0),
          }
        : {
            isBanned: false,
            banType: 'none',
            banReason: null,
            bannedUntil: null,
            strikeCount: 0,
          };
    } else {
      // Local dev fallback when SUPABASE_SERVICE_ROLE_KEY is not yet configured
      status = localCheckBan(deviceHash);
    }

    return NextResponse.json({
      ...status,
      deviceHash,
    });
  } catch (err) {
    console.error('[api/ban/check] Unexpected error:', err);
    return NextResponse.json(
      { error: 'সার্ভার ত্রুটি ঘটেছে।' },
      { status: 500 }
    );
  }
}
