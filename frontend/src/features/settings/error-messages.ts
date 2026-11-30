import { ApiError } from '@/lib/api/api-error';

/**
 * Codes whose backend message is already written for committee members (ADR 0010 §5), so it is
 * shown as it is. Everything else gets a plain fallback, never a status code (ADM-01).
 */
const SHOW_SERVER_MESSAGE = new Set([
  'NAVIGATION_PARENT_INVALID',
  'NAVIGATION_DEPTH_EXCEEDED',
  'NAVIGATION_CYCLE',
  'NAVIGATION_URL_REQUIRED',
  'NAVIGATION_ITEM_HAS_CHILDREN',
  'NAVIGATION_ORDER_MISMATCH',
  'UNKNOWN_PERMISSION',
]);

export const SETTINGS_MESSAGES = {
  loadSettingsFailed:
    'We could not load the website settings. Try again in a moment.',
  loadMenuFailed: 'We could not load this menu. Try again in a moment.',
  forbidden: 'Only a Super Admin can change website settings.',
  notFound: 'This link no longer exists. The list has been refreshed.',
  checkFields: 'Check the highlighted fields.',
  somethingWentWrong: 'Something went wrong. Try again.',
} as const;

export function settingsErrorMessage(error: unknown): string {
  if (!(error instanceof ApiError)) return SETTINGS_MESSAGES.somethingWentWrong;
  const body = error.body as { message?: unknown } | null;
  if (error.code && SHOW_SERVER_MESSAGE.has(error.code)) {
    if (typeof body?.message === 'string') return body.message;
  }
  if (error.status === 400) return SETTINGS_MESSAGES.checkFields;
  if (error.status === 403) return SETTINGS_MESSAGES.forbidden;
  if (error.status === 404) return SETTINGS_MESSAGES.notFound;
  return SETTINGS_MESSAGES.somethingWentWrong;
}
