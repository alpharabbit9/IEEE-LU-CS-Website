'use client';

import { useQuery } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import type { Session } from '../types';

export const SESSION_QUERY_KEY = ['me', 'session'] as const;

/** The signed-in member as the backend resolves it (`/me/session`), via the Next proxy. */
export function useSession() {
  return useQuery({
    queryKey: SESSION_QUERY_KEY,
    queryFn: () => browserApi<Session>('/me/session'),
    staleTime: 5 * 60_000,
  });
}
