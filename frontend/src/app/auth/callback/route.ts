import type { EmailOtpType } from '@supabase/supabase-js';
import { type NextRequest, NextResponse } from 'next/server';
import { safeNextPath } from '@/lib/auth/safe-next';
import { createSupabaseServerClient } from '@/lib/supabase/server';

/** Only the link types that end on the set-password page (ADR 0006 §8). */
const ACCEPTED_OTP_TYPES: readonly EmailOtpType[] = ['invite', 'recovery'];

/**
 * Where Supabase's email links land. A reset email sent by this app returns a PKCE `code`; an
 * invite or a customised email template returns a `token_hash` and `type`. Either way the session
 * cookie is set here, server-side, and the visitor moves on to the same-origin `next` path.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const next = safeNextPath(searchParams.get('next'));
  const code = searchParams.get('code');
  const tokenHash = searchParams.get('token_hash');
  const type = searchParams.get('type') as EmailOtpType | null;

  const supabase = await createSupabaseServerClient();
  let established = false;
  if (code) {
    established = !(await supabase.auth.exchangeCodeForSession(code)).error;
  } else if (tokenHash && type && ACCEPTED_OTP_TYPES.includes(type)) {
    established = !(
      await supabase.auth.verifyOtp({ type, token_hash: tokenHash })
    ).error;
  }

  const target = established ? next : '/forgot-password?link=expired';
  const response = NextResponse.redirect(new URL(target, origin));
  response.headers.set('cache-control', 'no-store');
  return response;
}
