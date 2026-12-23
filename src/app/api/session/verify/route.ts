import { NextResponse } from 'next/server';
import { validateButexStudentId } from '@/lib/auth/butexId';
import { issueVerifiedTicket } from '@/lib/server/sessionTicket';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  try {
    const body = (await req.json().catch(() => null)) as {
      studentId?: unknown;
      sessionId?: unknown;
    } | null;

    if (
      !body ||
      typeof body.studentId !== 'string' ||
      typeof body.sessionId !== 'string' ||
      body.sessionId.trim().length < 8 ||
      body.sessionId.trim().length > 128
    ) {
      return NextResponse.json(
        { valid: false, error: 'অবৈধ অনুরোধ। অনুগ্রহ করে আবার চেষ্টা করুন।' },
        { status: 400 }
      );
    }

    // Validate strictly in-memory — raw Student ID is NEVER logged or persisted anywhere
    const validation = validateButexStudentId(body.studentId);
    if (!validation.valid) {
      return NextResponse.json(
        { valid: false, error: validation.error ?? 'সঠিক BUTEX স্টুডেন্ট আইডি লিখুন।' },
        { status: 400 }
      );
    }

    const { ticket, exp } = issueVerifiedTicket(body.sessionId);

    return NextResponse.json({
      valid: true,
      tier: 'verified',
      ticket,
      exp,
      batchLabel: validation.batchLabel,
      departmentLabel: validation.departmentLabel,
    });
  } catch (err) {
    console.error('[api/session/verify] Unexpected error:', err);
    return NextResponse.json(
      { valid: false, error: 'ভেরিফিকেশন সম্পন্ন করা যায়নি।' },
      { status: 500 }
    );
  }
}
