import { ApiError } from './api-error';

/** Browser calls reach NestJS only through the Next proxy, which attaches the session token. */
export const PROXY_PREFIX = '/api/proxy/v1';

/** Pages that are themselves the way back in; a 401 there must not redirect to /login again. */
const AUTH_PAGES = ['/login', '/register', '/forgot-password', '/set-password'];

export function isAuthPage(pathname: string): boolean {
  return AUTH_PAGES.some(
    (page) => pathname === page || pathname.startsWith(`${page}/`),
  );
}

/** Sends the visitor to sign in and back here afterwards. */
export function redirectToLogin(): void {
  const { pathname, search } = window.location;
  if (isAuthPage(pathname)) return;
  // A full page load on purpose: it also drops every cached query of the session that just ended.
  // eslint-disable-next-line @next/next/no-location-assign-relative-destination
  window.location.assign(
    `/login?next=${encodeURIComponent(`${pathname}${search}`)}`,
  );
}

export interface BrowserRequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  /** Sent as JSON, or as multipart form data when it is a `FormData` (file uploads). */
  body?: unknown;
}

/**
 * For TanStack Query hooks. A 401 means the session is gone or no longer belongs to a member, so
 * the visitor is sent to /login?next=… (plan.md Phase 04); the call still rejects.
 */
export async function browserApi<T>(
  path: string,
  { method = 'GET', body }: BrowserRequestOptions = {},
): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' };
  const isForm = body instanceof FormData;
  // The browser writes the multipart boundary itself.
  if (body !== undefined && !isForm) {
    headers['Content-Type'] = 'application/json';
  }

  const response = await fetch(`${PROXY_PREFIX}${path}`, {
    method,
    headers,
    body: body === undefined || isForm ? body : JSON.stringify(body),
    credentials: 'same-origin',
    cache: 'no-store',
  });
  const parsed: unknown = await response.json().catch(() => null);
  if (response.status === 401) redirectToLogin();
  if (!response.ok) throw new ApiError(response.status, parsed);
  return parsed as T;
}
