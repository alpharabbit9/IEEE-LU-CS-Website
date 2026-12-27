'use server';

import { updateTag } from 'next/cache';
import { isSignedIn } from '@/lib/auth/session';
import {
  ABOUT_CONTENT_TAG,
  COMMITTEE_TAG,
  EVENTS_TAG,
  navigationTag,
  PARTNERS_TAG,
  SITE_SETTINGS_TAG,
  STATISTICS_TAG,
} from '../cache-tags';

export type PublicSiteData =
  | 'settings'
  | 'navigation'
  | 'about'
  | 'partners'
  | 'events'
  | 'committee'
  | 'statistics';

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
  if (data === 'about') {
    updateTag(ABOUT_CONTENT_TAG);
    return;
  }
  if (data === 'events') {
    updateTag(EVENTS_TAG);
    return;
  }
  if (data === 'committee') {
    updateTag(COMMITTEE_TAG);
    return;
  }
  if (data === 'statistics') {
    updateTag(STATISTICS_TAG);
    return;
  }
  if (data === 'partners') {
    updateTag(PARTNERS_TAG);
    return;
  }
  updateTag(navigationTag('HEADER'));
  updateTag(navigationTag('FOOTER'));
}
