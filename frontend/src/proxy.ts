import { createServerClient } from '@supabase/ssr';
import { type NextRequest, NextResponse } from 'next/server';
import { authCookieOptions } from '@/lib/auth/cookie-options';
import { getServerEnv } from '@/lib/env';
import { contentSecurityPolicy } from '@/lib/security-headers';

const POLICY_HEADER = 'Content-Security-Policy';

/** Signed-out visitors are sent to /login from here. UX only: the backend authorises every call. */
const SIGNED_IN_ONLY = /^\/(me|dashboard)(\/|$)/;

/**
 * Next.js 16 `proxy` (formerly `middleware`, ADR 0006 §8). Runs before every page, route handler
 * and Server Action: refreshes an expiring Supabase session so later code sees a valid token, and
 * keeps signed-out visitors away from member and dashboard pages.
 */
export async function proxy(request: NextRequest) {
  const env = getServerEnv();
  // Next reads the nonce from the request's policy and puts it on its own scripts.
  const policy = contentSecurityPolicy({
    nonce: Buffer.from(crypto.randomUUID()).toString('base64'),
    supabaseUrl: env.NEXT_PUBLIC_SUPABASE_URL,
    sentryDsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
    isDevelopment: process.env.NODE_ENV === 'development',
  });
  request.headers.set(POLICY_HEADER, policy);
  const next = () => {
    const answer = NextResponse.next({ request });
    answer.headers.set(POLICY_HEADER, policy);
    return answer;
  };
  let response = next();

  const supabase = createServerClient(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      cookieOptions: authCookieOptions(),
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (cookiesToSet, headers) => {
          // Refreshed cookies go both to the rest of this request and back to the browser.
          for (const { name, value } of cookiesToSet) {
            request.cookies.set(name, value);
          }
          response = next();
          for (const { name, value, options } of cookiesToSet) {
            response.cookies.set(name, value, authCookieOptions(options));
          }
          // No-store headers: a cached response carrying one user's cookies must never reach another.
          for (const [key, value] of Object.entries(headers ?? {})) {
            response.headers.set(key, value);
          }
        },
      },
    },
  );

  const { data } = await supabase.auth.getClaims();
  const signedIn = Boolean(data?.claims);

  const { pathname, search } = request.nextUrl;
  if (!signedIn && SIGNED_IN_ONLY.test(pathname)) {
    const login = new URL('/login', request.url);
    login.searchParams.set('next', `${pathname}${search}`);
    const redirect = NextResponse.redirect(login);
    for (const cookie of response.cookies.getAll())
      redirect.cookies.set(cookie);
    return redirect;
  }

  return response;
}

export const config = {
  // Everything except build assets and files in public/.
  matcher: ['/((?!_next/static|_next/image|assets/|favicon.ico).*)'],
};
