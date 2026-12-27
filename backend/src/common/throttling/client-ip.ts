import { createHash, timingSafeEqual } from 'node:crypto';
import { isIP } from 'node:net';

/** Headers the Next.js server adds to the requests it forwards (ADR 0015 §3). */
export const CLIENT_IP_HEADER = 'x-client-ip';
export const PROXY_SECRET_HEADER = 'x-proxy-secret';

const digest = (value: string) => createHash('sha256').update(value).digest();

/**
 * The visitor's address, as the Next.js server reports it. Believed only with the shared secret:
 * anyone can send the header, and a made-up address per request would defeat every rate limit.
 * Null means "use the connection's own address".
 */
export function trustedClientIp(
  headers: Record<string, unknown>,
  sharedSecret: string | undefined,
): string | null {
  const secret = headers[PROXY_SECRET_HEADER];
  const ip = headers[CLIENT_IP_HEADER];
  if (!sharedSecret || typeof secret !== 'string' || typeof ip !== 'string') {
    return null;
  }
  // Digests have equal length, which timingSafeEqual requires.
  if (!timingSafeEqual(digest(secret), digest(sharedSecret))) return null;
  return isIP(ip) === 0 ? null : ip;
}
