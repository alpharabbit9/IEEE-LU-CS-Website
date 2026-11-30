import { getServerEnv } from '@/lib/env';
import { ApiError } from './api-error';

export const API_PREFIX = '/api/v1';

/** A hung API must not hold a page render or Server Action open indefinitely. */
const REQUEST_TIMEOUT_MS = 10_000;

export interface ApiRequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  /** Sent as JSON. */
  body?: unknown;
  /** The Supabase access token, for endpoints that need a signed-in caller. */
  accessToken?: string | null;
  /**
   * Keep the answer in Next's data cache under these tags for `revalidate` seconds. Only for
   * public reads without a token; everything else is never cached.
   */
  cache?: { tags: string[]; revalidate: number };
}

/**
 * Server Components, Server Actions and route handlers call NestJS directly. Browser code never
 * does: it goes through the Next proxy, so no token ever reaches page JavaScript (RD-06).
 */
export async function apiRequest<T>(
  path: string,
  { method = 'GET', body, accessToken, cache }: ApiRequestOptions = {},
): Promise<T> {
  // A cached answer is shared by every visitor, so it must never be one fetched with someone's token.
  const cached = cache && !accessToken && method === 'GET';
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`;

  const response = await fetch(
    `${getServerEnv().API_BASE_URL}${API_PREFIX}${path}`,
    {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      ...(cached
        ? { next: { tags: cache.tags, revalidate: cache.revalidate } }
        : { cache: 'no-store' as const }),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    },
  );
  const parsed: unknown = await response.json().catch(() => null);
  if (!response.ok) throw new ApiError(response.status, parsed);
  return parsed as T;
}

export function apiGet<T>(path: string): Promise<T> {
  return apiRequest<T>(path);
}
