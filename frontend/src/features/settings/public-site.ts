import { apiRequest } from '@/lib/api/server-client';
import {
  navigationTag,
  PUBLIC_REVALIDATE_SECONDS,
  SITE_SETTINGS_TAG,
} from './cache-tags';
import type {
  NavigationLocation,
  NavItem,
  PublicNavigation,
  PublicSettings,
} from './types';

/** What the header and footer of every page are built from. */
export interface SiteChrome {
  settings: Record<string, string | null>;
  header: NavItem[];
  footer: NavItem[];
}

const cached = (tag: string) => ({
  cache: { tags: [tag], revalidate: PUBLIC_REVALIDATE_SECONDS },
});

/**
 * Server-side reads for the public header and footer (FOOT-01), from Next's shared data cache.
 * Every visitor gets the same anonymous menus: a token would make each signed-in page wait for an
 * authenticated API call, and the dashboard offers no permission-gated links (ADR 0011 §2).
 * A failing API must not take every page down with it, so each read falls back to empty: the
 * header keeps its logo and Login, the footer its base row.
 */
export async function getSiteChrome(): Promise<SiteChrome> {
  const [settings, header, footer] = await Promise.all([
    getPublicSettings(),
    getNavigation('HEADER'),
    getNavigation('FOOTER'),
  ]);
  return { settings, header, footer };
}

export async function getPublicSettings(): Promise<
  Record<string, string | null>
> {
  try {
    const { values } = await apiRequest<PublicSettings>(
      '/settings/public',
      cached(SITE_SETTINGS_TAG),
    );
    return values;
  } catch {
    return {};
  }
}

async function getNavigation(location: NavigationLocation): Promise<NavItem[]> {
  try {
    const { items } = await apiRequest<PublicNavigation>(
      `/navigation?location=${location}`,
      cached(navigationTag(location)),
    );
    return items;
  } catch {
    return [];
  }
}
