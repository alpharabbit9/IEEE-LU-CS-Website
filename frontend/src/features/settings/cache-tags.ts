import type { NavigationLocation } from './types';

/**
 * Next data-cache tags of the public reads (ADR 0010 §6). A dashboard save refreshes the matching
 * tag; otherwise cached answers expire after `PUBLIC_REVALIDATE_SECONDS`, the backend's own max-age.
 */
export const SITE_SETTINGS_TAG = 'site-settings';
export const ABOUT_CONTENT_TAG = 'about-content';
export const PARTNERS_TAG = 'partners';
export const EVENTS_TAG = 'events';
export const COMMITTEE_TAG = 'committee';
export const STATISTICS_TAG = 'statistics';

export function navigationTag(location: NavigationLocation): string {
  return `navigation:${location}`;
}

export const PUBLIC_REVALIDATE_SECONDS = 60;
