'use server';

import { revalidatePath } from 'next/cache';
import { headers } from 'next/headers';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { MESSAGES, passwordResetErrorMessage } from '../error-messages';
import {
  type ForgotPasswordValues,
  fieldErrorsOf,
  forgotPasswordSchema,
  type SetPasswordValues,
  setPasswordSchema,
} from '../schemas';
import type { FormResult } from '../types';

/**
 * This site's origin, for the link in the reset email. Next.js has already checked that a Server
 * Action's Origin header matches the host, and Supabase only redirects to its allow-listed URLs.
 */
async function siteOrigin(): Promise<string> {
  const requestHeaders = await headers();
  const origin = requestHeaders.get('origin');
  if (origin) return origin;
  const host =
    requestHeaders.get('x-forwarded-host') ?? requestHeaders.get('host');
  const protocol = requestHeaders.get('x-forwarded-proto') ?? 'http';
  return `${protocol}://${host}`;
}

/**
 * Sends Supabase's reset email (NC-08). The answer is the same whether or not an account exists
 * for the address, so the form cannot be used to find out who has an account.
 */
export async function requestPasswordReset(
  values: ForgotPasswordValues,
): Promise<FormResult<keyof ForgotPasswordValues>> {
  const parsed = forgotPasswordSchema.safeParse(values);
  if (!parsed.success) {
    return {
      ok: false,
      message: MESSAGES.checkFields,
      fieldErrors: fieldErrorsOf(parsed.error),
    };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.resetPasswordForEmail(
    parsed.data.email,
    { redirectTo: `${await siteOrigin()}/auth/callback?next=/set-password` },
  );
  const message = error ? passwordResetErrorMessage(error) : null;
  return message ? { ok: false, message } : { ok: true };
}

/** Sets the password for the session the invite or reset link established. */
export async function setPassword(
  values: SetPasswordValues,
): Promise<FormResult<keyof SetPasswordValues>> {
  const parsed = setPasswordSchema.safeParse(values);
  if (!parsed.success) {
    return {
      ok: false,
      message: MESSAGES.checkFields,
      fieldErrors: fieldErrorsOf(parsed.error),
    };
  }

  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) return { ok: false, message: MESSAGES.linkExpired };

  const { error } = await supabase.auth.updateUser({
    password: parsed.data.password,
  });
  if (error) {
    switch (error.code) {
      case 'same_password':
        return {
          ok: false,
          message: MESSAGES.checkFields,
          fieldErrors: { password: MESSAGES.samePassword },
        };
      case 'weak_password':
        return {
          ok: false,
          message: MESSAGES.checkFields,
          fieldErrors: { password: MESSAGES.weakPassword },
        };
      case 'reauthentication_needed':
        return { ok: false, message: MESSAGES.reauthenticate };
      default:
        return { ok: false, message: MESSAGES.somethingWentWrong };
    }
  }

  revalidatePath('/', 'layout');
  return { ok: true };
}
