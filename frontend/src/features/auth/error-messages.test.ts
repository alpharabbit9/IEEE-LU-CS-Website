import { AuthApiError, AuthRetryableFetchError } from '@supabase/supabase-js';
import { ApiError } from '@/lib/api/api-error';
import {
  MESSAGES,
  registrationFailure,
  signInErrorMessage,
} from './error-messages';

const apiError = (status: number, code: string, details?: object[]) =>
  new ApiError(status, { statusCode: status, code, message: 'x', details });

describe('signInErrorMessage', () => {
  it.each([
    [
      new AuthApiError('x', 400, 'invalid_credentials'),
      MESSAGES.invalidCredentials,
    ],
    [
      new AuthApiError('x', 429, 'over_request_rate_limit'),
      MESSAGES.signInRateLimited,
    ],
    [
      new AuthApiError('x', 400, 'email_not_confirmed'),
      MESSAGES.emailNotConfirmed,
    ],
    [new AuthRetryableFetchError('down', 0), MESSAGES.authUnreachable],
    [
      new AuthApiError('x', 503, 'unexpected_failure'),
      MESSAGES.authUnreachable,
    ],
  ])('maps %p to plain language', (error, message) => {
    expect(signInErrorMessage(error)).toBe(message);
  });
});

describe('registrationFailure', () => {
  it('answers INVALID_IEEE_ID with the roster message and marks the IEEE ID field', () => {
    expect(registrationFailure(apiError(422, 'INVALID_IEEE_ID'))).toEqual({
      ok: false,
      message: MESSAGES.invalidIeeeId,
      fieldErrors: { ieeeId: 'Invalid IEEE ID.' },
    });
    expect(MESSAGES.invalidIeeeId).toMatch(/^Invalid IEEE ID\./);
  });

  it.each([
    ['EMAIL_ALREADY_REGISTERED', 409, 'email'],
    ['STUDENT_ID_ALREADY_REGISTERED', 409, 'studentId'],
    ['WEAK_PASSWORD', 422, 'password'],
  ])('puts %s under the %s field', (code, status, field) => {
    const result = registrationFailure(apiError(status, code));
    expect(result.ok).toBe(false);
    expect(!result.ok && result.fieldErrors).toHaveProperty(field);
  });

  it('maps backend validation details onto known fields only', () => {
    const result = registrationFailure(
      apiError(400, 'VALIDATION_ERROR', [
        { field: 'batch', messages: ['x'] },
        { field: 'role', messages: ['x'] },
      ]),
    );
    expect(!result.ok && result.fieldErrors).toEqual({
      batch: 'Check this field.',
    });
  });

  it.each([
    [apiError(409, 'ACCOUNT_ALREADY_EXISTS'), MESSAGES.accountExists],
    [apiError(429, 'RATE_LIMITED'), MESSAGES.signUpRateLimited],
    [apiError(503, 'AUTH_PROVIDER_UNAVAILABLE'), MESSAGES.signUpUnavailable],
    [apiError(500, 'INTERNAL_ERROR'), MESSAGES.somethingWentWrong],
    [new TypeError('fetch failed'), MESSAGES.serverUnreachable],
  ])('gives a form-level message for %p', (error, message) => {
    expect(registrationFailure(error)).toEqual({ ok: false, message });
  });
});
