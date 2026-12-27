import { cache } from 'react';
import {
  COMMITTEE_TAG,
  PUBLIC_REVALIDATE_SECONDS,
} from '@/features/settings/cache-tags';
import { ApiError } from '@/lib/api/api-error';
import { apiRequest } from '@/lib/api/server-client';
import type { Committee } from './types';

/** The current committee, or the one of a session. Shared by the page and its metadata. */
export const getCommittee = cache(
  async (session?: string): Promise<Committee | 'missing' | 'unavailable'> => {
    try {
      return await apiRequest<Committee>(
        session ? `/team/${encodeURIComponent(session)}` : '/team',
        {
          cache: {
            tags: [COMMITTEE_TAG],
            revalidate: PUBLIC_REVALIDATE_SECONDS,
          },
        },
      );
    } catch (error) {
      return error instanceof ApiError && error.status === 404
        ? 'missing'
        : 'unavailable';
    }
  },
);
