import { NextResponse } from 'next/server';
import { verifySessionTicket } from '@/lib/server/sessionTicket';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  try {
    const body = (await req.json().catch(() => null)) as {
      ticket?: unknown;
      sessionId?: unknown;
    } | null;

    if (!body) {
      return NextResponse.json({ verified: false }, { status: 400 });
    }

    const verified = verifySessionTicket(body.ticket, body.sessionId);
    return NextResponse.json({ verified });
  } catch {
    return NextResponse.json({ verified: false }, { status: 500 });
  }
}
