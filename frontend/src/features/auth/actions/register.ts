'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { apiRequest } from '@/lib/api/server-client';
import { safeNextPath } from '@/lib/auth/safe-next';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { MESSAGES, registrationFailure } from '../error-messages';
import { fieldErrorsOf, type RegisterValues, registerSchema } from '../schemas';
import type { FormResult } from '../types';

/**
 * Roster-gated sign-up (ADR 0006): the backend checks IEEE ID + name against the roster and
 * creates the account; then the member is signed in here, so the session cookie is set on this
 * site and the password never goes anywhere but Supabase and our own backend.
 */
export async function register(
  values: RegisterValues,
  next: string,
): Promise<FormResult<keyof RegisterValues>> {
  const parsed = registerSchema.safeParse(values);
  if (!parsed.success) {
    return {
      ok: false,
      message: MESSAGES.checkFields,
      fieldErrors: fieldErrorsOf(parsed.error),
    };
  }

  // confirmPassword is a form concern; the API forbids unknown fields.
  const {
    fullName,
    ieeeId,
    email,
    password,
    studentId,
    department,
    batch,
    section,
  } = parsed.data;
  try {
    await apiRequest('/accounts', {
      method: 'POST',
      body: {
        fullName,
        ieeeId,
        email,
        password,
        studentId,
        department,
        batch,
        section,
      },
    });
  } catch (error) {
    return registrationFailure(error);
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  // The account exists either way; if signing in right away failed, the login page says so.
  if (error) redirect('/login?registered=1');

  revalidatePath('/', 'layout');
  redirect(safeNextPath(next));
}
