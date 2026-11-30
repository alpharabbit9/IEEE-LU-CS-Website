'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { refreshPublicSite } from '../actions/refresh-public-site';
import type { AdminNavigation, NavigationLocation } from '../types';

const navigationKey = (location: NavigationLocation) =>
  ['admin', 'navigation', location] as const;

export function useAdminNavigation(location: NavigationLocation) {
  return useQuery({
    queryKey: navigationKey(location),
    queryFn: () =>
      browserApi<AdminNavigation>(`/admin/navigation?location=${location}`),
  });
}

export interface NavItemInput {
  label?: string;
  url?: string | null;
  parentId?: string | null;
  isVisible?: boolean;
}

export type NavigationChange =
  | { kind: 'create'; body: NavItemInput }
  | { kind: 'update'; id: string; body: NavItemInput }
  | { kind: 'delete'; id: string }
  | { kind: 'reorder'; parentId: string | null; orderedIds: string[] };

function send(location: NavigationLocation, change: NavigationChange) {
  switch (change.kind) {
    case 'create':
      return browserApi<AdminNavigation>('/admin/navigation', {
        method: 'POST',
        body: { location, ...change.body },
      });
    case 'update':
      return browserApi<AdminNavigation>(`/admin/navigation/${change.id}`, {
        method: 'PATCH',
        body: change.body,
      });
    case 'delete':
      return browserApi<AdminNavigation>(`/admin/navigation/${change.id}`, {
        method: 'DELETE',
      });
    case 'reorder':
      return browserApi<AdminNavigation>('/admin/navigation/order', {
        method: 'PUT',
        body: {
          location,
          parentId: change.parentId,
          orderedIds: change.orderedIds,
        },
      });
  }
}

/**
 * Every navigation write answers with the whole menu as it now is, which replaces the cached one;
 * then the public header and footer are refreshed. A failed write refetches the menu, since it may
 * have changed underneath (for example a 404 or an order mismatch).
 */
export function useNavigationChange(location: NavigationLocation) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (change: NavigationChange) => send(location, change),
    onSuccess: async (menu) => {
      client.setQueryData(navigationKey(location), menu);
      // The save itself succeeded; if the refresh fails the public pages catch up within a minute.
      await refreshPublicSite('navigation').catch(() => undefined);
    },
    onError: () =>
      client.invalidateQueries({ queryKey: navigationKey(location) }),
  });
}
