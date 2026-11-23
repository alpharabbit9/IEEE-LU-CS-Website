import { getServerEnv } from '@/lib/env';

export const API_PREFIX = '/api/v1';

/** A non-2xx answer from the API. `body` is the standard error envelope when the API sent one. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly body: unknown,
  ) {
    super(`API request failed with status ${status}`);
    this.name = 'ApiError';
  }
}

/** GET for Server Components and route handlers. Browser code goes through the Next proxy instead. */
export async function apiGet<T>(path: string): Promise<T> {
  const response = await fetch(
    `${getServerEnv().API_BASE_URL}${API_PREFIX}${path}`,
    {
      headers: { Accept: 'application/json' },
      cache: 'no-store',
    },
  );
  const body: unknown = await response.json().catch(() => null);
  if (!response.ok) throw new ApiError(response.status, body);
  return body as T;
}
