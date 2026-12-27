import { headers } from 'next/headers';
import { cache } from 'react';
import { ApiError } from '@/lib/api/api-error';
import { apiRequest } from '@/lib/api/server-client';
import type { Verification } from './types';

/** CER-04, CER-10. Asked once per page view, in the name of the visitor, so the limit is theirs. */
export const verifyCertificate = cache(
  async (code: string): Promise<Verification | 'limited' | 'unavailable'> => {
    try {
      return await apiRequest<Verification>(
        `/certificates/${encodeURIComponent(code)}`,
        { visitor: await headers() },
      );
    } catch (error) {
      return error instanceof ApiError && error.status === 429
        ? 'limited'
        : 'unavailable';
    }
  },
);
