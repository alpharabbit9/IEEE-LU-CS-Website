'use server';

import { updateTag } from 'next/cache';
import { isSignedIn } from '@/lib/auth/session';
import { navigationTag, SITE_SETTINGS_TAG } from '../cache-tags';

export type PublicSiteData = 'settings' | 'navigation';

/**
 * Called after a dashboard save succeeded (the API already authorised and stored it): drops the
 * cached public answers so the next page shows the change at once. It changes no data, so a
 * signed-in session is enough to call it.
 */
export async function refreshPublicSite(data: PublicSiteData): Promise<void> {
  if (!(await isSignedIn())) return;
  if (data === 'settings') {
    updateTag(SITE_SETTINGS_TAG);
    return;
  }
  updateTag(navigationTag('HEADER'));
  updateTag(navigationTag('FOOTER'));
}
