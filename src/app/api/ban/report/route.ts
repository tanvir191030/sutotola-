import { NextResponse } from 'next/server';
import {
  computeDeviceHash,
  extractClientIp,
  isValidDeviceHash,
  isValidVisitorId,
  localCheckBan,
  localRecordReport,
} from '@/lib/server/banCrypto';
import { getSupabaseAdminClient } from '@/lib/supabase/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  try {
    const body = (await req.json().catch(() => null)) as {
      visitorId?: unknown;
      reportedDeviceHash?: unknown;
      reason?: unknown;
    } | null;

    if (!body || !isValidVisitorId(body.visitorId)) {
      return NextResponse.json(
        { error: 'অবৈধ রিপোর্টার পরিচয়পত্র।' },
        { status: 400 }
      );
    }

    if (!isValidDeviceHash(body.reportedDeviceHash)) {
      return NextResponse.json(
        { error: 'অবৈধ অভিযুক্ত ডিভাইস তথ্য।' },
        { status: 400 }
      );
    }

    const clientIp = extractClientIp(req);
    const reporterHash = computeDeviceHash(body.visitorId, clientIp);
    const targetHash = body.reportedDeviceHash;

    if (reporterHash === targetHash) {
      return NextResponse.json(
        { error: 'নিজের ডিভাইস রিপোর্ট করা যাবে না।' },
        { status: 400 }
      );
    }

    const supabase = getSupabaseAdminClient();

    if (supabase) {
      // Prevent already-banned devices from weaponizing the report endpoint
      const { data: reporterCheck } = await supabase.rpc('check_device_ban', {
        p_device_hash: reporterHash,
      });
      const reporterRow = Array.isArray(reporterCheck) ? reporterCheck[0] : reporterCheck;
      if (reporterRow?.is_banned) {
        return NextResponse.json(
          { error: 'সীমাবদ্ধ ডিভাইস থেকে রিপোর্ট করা যাবে না।' },
          { status: 403 }
        );
      }

      // Atomically append unique reporter hash; 3 distinct reporters in 24h auto-bans target in banned_devices
      const { error } = await supabase.rpc('record_unique_report', {
        p_target_hash: targetHash,
        p_reporter_hash: reporterHash,
      });

      if (error) {
        console.error('[api/ban/report] Supabase RPC error:', error.message);
        return NextResponse.json(
          { error: 'রিপোর্ট জমা দেওয়া যায়নি।' },
          { status: 500 }
        );
      }
    } else {
      const reporterStatus = localCheckBan(reporterHash);
      if (reporterStatus.isBanned) {
        return NextResponse.json(
          { error: 'সীমাবদ্ধ ডিভাইস থেকে রিপোর্ট করা যাবে না।' },
          { status: 403 }
        );
      }
      localRecordReport(targetHash, reporterHash);
    }

    // Uniform response prevents attackers from probing exact report counts on a peer
    return NextResponse.json({
      ok: true,
      reported: true,
    });
  } catch (err) {
    console.error('[api/ban/report] Unexpected error:', err);
    return NextResponse.json(
      { error: 'সার্ভার ত্রুটি ঘটেছে।' },
      { status: 500 }
    );
  }
}
