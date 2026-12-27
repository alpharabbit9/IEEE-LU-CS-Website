import {
  PUBLIC_REVALIDATE_SECONDS,
  STATISTICS_TAG,
} from '@/features/settings/cache-tags';
import { apiRequest } from '@/lib/api/server-client';
import type { Statistic } from './types';

/** Null when the API cannot be reached: the pages leave the numbers out. */
export async function getStatistics(): Promise<Statistic[] | null> {
  try {
    const { items } = await apiRequest<{ items: Statistic[] }>(
      '/statistics/public',
      {
        cache: {
          tags: [STATISTICS_TAG],
          revalidate: PUBLIC_REVALIDATE_SECONDS,
        },
      },
    );
    return items;
  } catch {
    return null;
  }
}
