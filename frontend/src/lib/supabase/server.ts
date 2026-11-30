import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { authCookieOptions } from '@/lib/auth/cookie-options';
import { getServerEnv } from '@/lib/env';

/**
 * Supabase for Server Components, Server Actions and route handlers. There is deliberately no
 * browser client: the session lives only in HttpOnly cookies (RD-06). Create one per request.
 */
export async function createSupabaseServerClient() {
  const cookieStore = await cookies();
  const env = getServerEnv();

  return createServerClient(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      cookieOptions: authCookieOptions(),
      cookies: {
        getAll: () => cookieStore.getAll(),
        setAll: (cookiesToSet) => {
          try {
            for (const { name, value, options } of cookiesToSet) {
              cookieStore.set(name, value, authCookieOptions(options));
            }
          } catch {
            // A Server Component cannot write cookies. proxy.ts has already refreshed the session
            // for this request, so nothing is lost.
          }
        },
      },
    },
  );
}
