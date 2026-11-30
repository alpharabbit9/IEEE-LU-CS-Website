'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { ApiError } from '@/lib/api/api-error';
import { apiRequest } from '@/lib/api/server-client';
import { safeNextPath } from '@/lib/auth/safe-next';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { MESSAGES, signInErrorMessage } from '../error-messages';
import { fieldErrorsOf, type LoginValues, loginSchema } from '../schemas';
import type { FormResult } from '../types';

/**
 * Only a 401 means "no chapter member behind this account". Any other failure (the API briefly
 * down) does not block a valid sign-in; the backend still checks every later request.
 */
async function isChapterMember(accessToken: string): Promise<boolean> {
  try {
    await apiRequest('/me/session', { accessToken });
    return true;
  } catch (error) {
    return !(error instanceof ApiError && error.status === 401);
  }
}

export async function signIn(
  values: LoginValues,
  next: string,
): Promise<FormResult<keyof LoginValues>> {
  const parsed = loginSchema.safeParse(values);
  if (!parsed.success) {
    return {
      ok: false,
      message: MESSAGES.checkFields,
      fieldErrors: fieldErrorsOf(parsed.error),
    };
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) return { ok: false, message: signInErrorMessage(error) };

  // A Supabase user is not yet a chapter identity. Without a member row the backend answers 401 to
  // everything, so the session is dropped here instead of lingering (ADR 0006 §8).
  if (!(await isChapterMember(data.session.access_token))) {
    await supabase.auth.signOut({ scope: 'local' });
    return { ok: false, message: MESSAGES.notAMember };
  }

  revalidatePath('/', 'layout');
  redirect(safeNextPath(next));
}
