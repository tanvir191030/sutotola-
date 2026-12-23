import crypto from 'node:crypto';

if (typeof window !== 'undefined') {
  throw new Error('server/sessionTicket.ts must NEVER be imported in browser code.');
}

const DEV_FALLBACK_SECRET = 'butex-chat-local-dev-ticket-secret-do-not-use-in-prod';
const TICKET_TTL_MS = 6 * 60 * 60 * 1000; // 6 hours

export interface SessionTicketPayload {
  sid: string;
  tier: 'verified';
  exp: number;
}

function getTicketSecret(): string {
  const secret =
    process.env.SESSION_TICKET_SECRET?.trim() || process.env.BAN_HASH_SALT?.trim();
  if (!secret) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('BAN_HASH_SALT or SESSION_TICKET_SECRET is required in production.');
    }
    return DEV_FALLBACK_SECRET;
  }
  // Domain separation from device ban hashing
  return crypto.createHash('sha256').update(`sutotola-ticket-v1:${secret}`, 'utf8').digest('hex');
}

function signPayload(encodedPayload: string): string {
  return crypto
    .createHmac('sha256', getTicketSecret())
    .update(encodedPayload, 'utf8')
    .digest('base64url');
}

/**
 * Issues a stateless HMAC-SHA256 verified BUTEX session ticket bound to the ephemeral tab sessionId.
 * Zero Student ID or PII is embedded in the ticket.
 */
export function issueVerifiedTicket(sessionId: string): { ticket: string; exp: number } {
  const exp = Date.now() + TICKET_TTL_MS;
  const payload: SessionTicketPayload = {
    sid: sessionId.trim(),
    tier: 'verified',
    exp,
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = signPayload(encoded);
  return { ticket: `${encoded}.${sig}`, exp };
}

/**
 * Verifies a peer's session ticket and confirms it is valid, unexpired, and bound to expectedSessionId.
 */
export function verifySessionTicket(ticket: unknown, expectedSessionId: unknown): boolean {
  if (typeof ticket !== 'string' || typeof expectedSessionId !== 'string') return false;
  const parts = ticket.split('.');
  if (parts.length !== 2) return false;

  const [encoded, providedSig] = parts;
  if (!encoded || !providedSig) return false;

  const expectedSig = signPayload(encoded);
  const a = Buffer.from(providedSig, 'utf8');
  const b = Buffer.from(expectedSig, 'utf8');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return false;
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, 'base64url').toString('utf8')
    ) as Partial<SessionTicketPayload>;

    if (parsed.tier !== 'verified') return false;
    if (typeof parsed.sid !== 'string' || parsed.sid !== expectedSessionId.trim()) return false;
    if (typeof parsed.exp !== 'number' || parsed.exp <= Date.now()) return false;
    return true;
  } catch {
    return false;
  }
}
