import { isURL } from 'class-validator';

export const NAVIGATION_URL_MAX_LENGTH = 2048;

const SAME_SITE_PATH = /^\/(?![/\\])[^\s\\]*$/;

/**
 * A navigation link is a same-site path (`/events`, `/about#mission`) or an absolute `https://`
 * link (plan.md Phase 08). Protocol-relative (`//host`), backslash tricks, `http:`, `javascript:`,
 * `mailto:` and anything with whitespace or control characters are refused.
 */
export function isNavigationUrl(value: unknown): boolean {
  if (typeof value !== 'string') return false;
  if (value.length === 0 || value.length > NAVIGATION_URL_MAX_LENGTH) {
    return false;
  }
  if (value.startsWith('/')) return SAME_SITE_PATH.test(value);
  return isURL(value, {
    protocols: ['https'],
    require_protocol: true,
    require_valid_protocol: true,
    disallow_auth: true,
  });
}
