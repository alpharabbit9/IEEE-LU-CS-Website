import { forbidden, redirect } from 'next/navigation';
import { cache } from 'react';
import type { Session } from '@/features/auth/types';
import { ApiError } from '@/lib/api/api-error';
import { apiRequest } from '@/lib/api/server-client';
import { getAccessToken, isSignedIn } from '@/lib/auth/session';

/**
 * The roles that open the dashboard (ADM-04). This only decides whether the shell renders: every
 * dashboard API call is still authorised by NestJS from the database (Architecture.md §72).
 */
export const ADMIN_ROLES: readonly string[] = [
  'DEPARTMENT_ADMIN',
  'EXECUTIVE_ADMIN',
  'SUPER_ADMIN',
];

export function hasAdminRole(roles: readonly string[]): boolean {
  return roles.some((role) => ADMIN_ROLES.includes(role));
}

export type DashboardAccess =
  { status: 'granted'; session: Session } | { status: 'unavailable' };

const LOGIN_PATH = `/login?next=${encodeURIComponent('/dashboard')}`;

/**
 * Who may see `/dashboard/**` (ADR 0007 §3). The layout and every page call it; `cache` makes that
 * one principal fetch per request. A page must call it too: layouts do not re-render on client
 * navigation, and a page must never render for someone the layout turned away.
 *
 * - no Supabase session → `/login` (the proxy normally redirects first, with the exact path);
 * - signed in but no live member (401/403) or no admin role → the 403 page, never `/login`, which
 *   would loop because the session is valid;
 * - API unreachable or failing → `unavailable`, which the layout explains in plain language.
 */
export const getDashboardAccess = cache(async (): Promise<DashboardAccess> => {
  if (!(await isSignedIn())) redirect(LOGIN_PATH);

  let session: Session;
  try {
    session = await apiRequest<Session>('/me/session', {
      accessToken: await getAccessToken(),
    });
  } catch (error) {
    if (
      error instanceof ApiError &&
      (error.status === 401 || error.status === 403)
    ) {
      forbidden();
    }
    return { status: 'unavailable' };
  }

  if (!hasAdminRole(session.roles)) forbidden();
  return { status: 'granted', session };
});
