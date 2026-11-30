import type { AuthError } from '@supabase/supabase-js';
import { ApiError } from '@/lib/api/api-error';
import type { FormResult } from './types';
import type { RegisterValues } from './schemas';

/** Plain-language copy (ADR-01): what happened and what to do, never a status code. */
export const MESSAGES = {
  invalidCredentials: 'Email or password is incorrect.',
  signInRateLimited: 'Too many attempts. Wait a few minutes, then try again.',
  authUnreachable:
    'We could not reach the sign-in service. Try again in a moment.',
  signInFailed: 'Signing in did not work. Try again.',
  emailNotConfirmed:
    'Confirm your email address first, using the link we sent you.',
  notAMember:
    'This account is not linked to a chapter member. Contact the chapter committee if you think this is wrong.',
  checkFields: 'Check the highlighted fields.',
  invalidIeeeId:
    'Invalid IEEE ID. No club member with this IEEE ID and name is on the chapter roster. Check that both match your club registration.',
  accountExists:
    'An account already exists for this IEEE ID. Sign in, or reset your password if you forgot it.',
  emailTaken: 'This email address is already used by another account.',
  studentIdTaken: 'This student ID is already registered to another member.',
  weakPassword: 'This password is too weak. Choose a longer, less common one.',
  signUpRateLimited:
    'Too many sign-ups right now. Wait a minute, then try again.',
  signUpUnavailable: 'Accounts cannot be created right now. Try again shortly.',
  serverUnreachable: 'We could not reach the server. Try again in a moment.',
  somethingWentWrong: 'Something went wrong. Try again.',
  resetRateLimited:
    'Too many reset requests. Wait a few minutes, then try again.',
  linkExpired:
    'Your reset link has expired or was already used. Request a new one.',
  samePassword: 'Choose a password different from your current one.',
  reauthenticate:
    'For your security, sign in again before changing your password.',
} as const;

function isUnreachable(error: AuthError): boolean {
  return (
    error.status === undefined || error.status === 0 || error.status >= 500
  );
}

export function isRateLimited(error: AuthError): boolean {
  return (
    error.status === 429 ||
    error.code === 'over_request_rate_limit' ||
    error.code === 'over_email_send_rate_limit'
  );
}

export function signInErrorMessage(error: AuthError): string {
  if (isRateLimited(error)) return MESSAGES.signInRateLimited;
  if (error.code === 'email_not_confirmed') return MESSAGES.emailNotConfirmed;
  // Older Auth servers send a bare 400 without a code for wrong credentials.
  if (error.code === 'invalid_credentials' || error.status === 400) {
    return MESSAGES.invalidCredentials;
  }
  if (isUnreachable(error)) return MESSAGES.authUnreachable;
  return MESSAGES.signInFailed;
}

/**
 * Only failures the visitor can act on. Anything else (including "no such account") is reported
 * as success, so the reset form never reveals who has an account.
 */
export function passwordResetErrorMessage(error: AuthError): string | null {
  if (isRateLimited(error)) return MESSAGES.resetRateLimited;
  if (isUnreachable(error)) return MESSAGES.authUnreachable;
  return null;
}

type RegisterField = keyof RegisterValues;
const REGISTER_FIELDS = new Set<string>([
  'fullName',
  'ieeeId',
  'email',
  'password',
  'studentId',
  'department',
  'batch',
  'section',
]);

/** Maps `POST /api/v1/accounts` failures (backend error codes, ADR 0006) to the sign-up form. */
export function registrationFailure(error: unknown): FormResult<RegisterField> {
  if (!(error instanceof ApiError)) {
    return { ok: false, message: MESSAGES.serverUnreachable };
  }
  switch (error.code) {
    case 'INVALID_IEEE_ID':
      return {
        ok: false,
        message: MESSAGES.invalidIeeeId,
        fieldErrors: { ieeeId: 'Invalid IEEE ID.' },
      };
    case 'ACCOUNT_ALREADY_EXISTS':
      return { ok: false, message: MESSAGES.accountExists };
    case 'EMAIL_ALREADY_REGISTERED':
      return {
        ok: false,
        message: MESSAGES.checkFields,
        fieldErrors: { email: MESSAGES.emailTaken },
      };
    case 'STUDENT_ID_ALREADY_REGISTERED':
      return {
        ok: false,
        message: MESSAGES.checkFields,
        fieldErrors: { studentId: MESSAGES.studentIdTaken },
      };
    case 'WEAK_PASSWORD':
      return {
        ok: false,
        message: MESSAGES.checkFields,
        fieldErrors: { password: MESSAGES.weakPassword },
      };
    case 'VALIDATION_ERROR': {
      const fieldErrors: Partial<Record<RegisterField, string>> = {};
      for (const { field } of error.details ?? []) {
        if (REGISTER_FIELDS.has(field)) {
          fieldErrors[field as RegisterField] = 'Check this field.';
        }
      }
      return { ok: false, message: MESSAGES.checkFields, fieldErrors };
    }
  }
  if (error.status === 429) {
    return { ok: false, message: MESSAGES.signUpRateLimited };
  }
  if (error.status === 503) {
    return { ok: false, message: MESSAGES.signUpUnavailable };
  }
  return { ok: false, message: MESSAGES.somethingWentWrong };
}
