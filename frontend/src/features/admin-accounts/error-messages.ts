import { ApiError } from '@/lib/api/api-error';

/**
 * Codes whose backend message is already written for committee members (ADR 0008 §4, §7), so it
 * is shown as it is. Everything else gets a plain fallback, never a status code (ADM-01).
 */
const SHOW_SERVER_MESSAGE = new Set([
  'EMAIL_ALREADY_REGISTERED',
  'INVITE_NOT_SENT',
  'DEPARTMENT_ADMIN_SCOPE_REQUIRED',
  'SCOPES_REQUIRE_DEPARTMENT_ADMIN',
  'UNKNOWN_CONTENT_DOMAIN',
  'ROLE_ALREADY_ASSIGNED',
  'ROLE_NOT_ASSIGNED',
  'LAST_SUPER_ADMIN',
  'RATE_LIMITED',
  'AUTH_PROVIDER_UNAVAILABLE',
]);

export const ADMIN_MESSAGES = {
  loadFailed: 'We could not load the accounts. Try again in a moment.',
  sectionsFailed: 'We could not load the list of sections. Try again.',
  forbidden: 'Only a Super Admin can manage admin accounts.',
  notFound: 'This account no longer exists. Refresh the list.',
  checkFields: 'Check the highlighted fields.',
  somethingWentWrong: 'Something went wrong. Try again.',
} as const;

export function adminErrorMessage(error: unknown): string {
  if (!(error instanceof ApiError)) return ADMIN_MESSAGES.somethingWentWrong;
  const body = error.body as { message?: unknown } | null;
  if (error.code && SHOW_SERVER_MESSAGE.has(error.code)) {
    if (typeof body?.message === 'string') return body.message;
  }
  if (error.status === 400) return ADMIN_MESSAGES.checkFields;
  if (error.status === 403) return ADMIN_MESSAGES.forbidden;
  if (error.status === 404) return ADMIN_MESSAGES.notFound;
  return ADMIN_MESSAGES.somethingWentWrong;
}
