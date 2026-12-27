import {
  PARTNERS_TAG,
  PUBLIC_REVALIDATE_SECONDS,
} from '@/features/settings/cache-tags';
import { apiRequest } from '@/lib/api/server-client';
import type { PartnerGroup, PublicPartners } from './types';

/** Null when the API cannot be reached, so the page can say so instead of failing. */
export async function getPublicPartners(
  group: PartnerGroup,
): Promise<PublicPartners | null> {
  try {
    return await apiRequest<PublicPartners>(`/partners?group=${group}`, {
      cache: { tags: [PARTNERS_TAG], revalidate: PUBLIC_REVALIDATE_SECONDS },
    });
  } catch {
    return null;
  }
}
