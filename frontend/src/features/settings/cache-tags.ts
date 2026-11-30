import type { NavigationLocation } from './types';

/**
 * Next data-cache tags of the public reads (ADR 0010 §6). A dashboard save refreshes the matching
 * tag; otherwise cached answers expire after `PUBLIC_REVALIDATE_SECONDS`, the backend's own max-age.
 */
export const SITE_SETTINGS_TAG = 'site-settings';

export function navigationTag(location: NavigationLocation): string {
  return `navigation:${location}`;
}

export const PUBLIC_REVALIDATE_SECONDS = 60;
