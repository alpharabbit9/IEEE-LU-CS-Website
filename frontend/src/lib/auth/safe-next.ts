const FALLBACK = '/';
const PLACEHOLDER_ORIGIN = 'http://same-origin.invalid';

/**
 * The post-login destination, only if it is a path on this site. Anything that could leave the
 * origin (`//evil.example`, `/\evil.example`, `https://…`, `javascript:`) falls back to `/`, so the
 * `next` parameter can never become an open redirect.
 */
export function safeNextPath(value: unknown): string {
  if (typeof value !== 'string' || !value.startsWith('/')) return FALLBACK;
  // Browsers treat a backslash like a slash, and control characters are stripped, so either can
  // smuggle a second leading slash past the check below.
  if (/[\\\u0000-\u001f\u007f]/.test(value)) return FALLBACK;

  let url: URL;
  try {
    url = new URL(value, PLACEHOLDER_ORIGIN);
  } catch {
    return FALLBACK;
  }
  if (url.origin !== PLACEHOLDER_ORIGIN) return FALLBACK;
  return `${url.pathname}${url.search}${url.hash}`;
}
