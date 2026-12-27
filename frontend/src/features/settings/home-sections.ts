import { apiRequest } from '@/lib/api/server-client';
import { PUBLIC_REVALIDATE_SECONDS, SITE_SETTINGS_TAG } from './cache-tags';
import type { HomeSectionKey } from './types';

/** The sections of Home that are switched off (ADM-07). Without an answer, everything is shown. */
export async function getHiddenSections(): Promise<HomeSectionKey[]> {
  try {
    const { hidden } = await apiRequest<{ hidden: HomeSectionKey[] }>(
      '/home/sections',
      {
        cache: {
          tags: [SITE_SETTINGS_TAG],
          revalidate: PUBLIC_REVALIDATE_SECONDS,
        },
      },
    );
    return hidden;
  } catch {
    return [];
  }
}
