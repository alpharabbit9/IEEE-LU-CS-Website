import type { CookieOptions } from '@supabase/ssr';

/**
 * Applied to every cookie Supabase writes, whatever it asks for: `@supabase/ssr` defaults to
 * `httpOnly: false`, which would let page JavaScript read the session (NFR-05, ADR 0006 §8). The
 * library's lifetime (`maxAge`) is kept; everything security-relevant is fixed here.
 */
export function authCookieOptions(options: CookieOptions = {}): CookieOptions {
  return {
    ...options,
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
  };
}
