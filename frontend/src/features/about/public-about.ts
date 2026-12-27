import {
  ABOUT_CONTENT_TAG,
  PUBLIC_REVALIDATE_SECONDS,
} from '@/features/settings/cache-tags';
import { apiRequest } from '@/lib/api/server-client';
import type { AboutContent } from './types';

/** Null when the API cannot be reached, so the page can say so instead of failing. */
export async function getAboutContent(): Promise<AboutContent | null> {
  try {
    return await apiRequest<AboutContent>('/about', {
      cache: {
        tags: [ABOUT_CONTENT_TAG],
        revalidate: PUBLIC_REVALIDATE_SECONDS,
      },
    });
  } catch {
    return null;
  }
}
