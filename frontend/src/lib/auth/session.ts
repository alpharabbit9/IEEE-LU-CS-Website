import { createSupabaseServerClient } from '@/lib/supabase/server';

/**
 * The Supabase user id of a valid session, or null. `getClaims()` verifies the token's signature;
 * it says nothing about chapter membership, which only the backend decides.
 */
export async function getSignedInUserId(): Promise<string | null> {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.auth.getClaims();
  return data?.claims.sub ?? null;
}

export async function isSignedIn(): Promise<boolean> {
  return (await getSignedInUserId()) !== null;
}

/** The access token to forward to NestJS, which verifies it itself; null when signed out. */
export async function getAccessToken(): Promise<string | null> {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.auth.getSession();
  return data.session?.access_token ?? null;
}
