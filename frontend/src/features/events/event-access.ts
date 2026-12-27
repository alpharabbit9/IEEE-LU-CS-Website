import { forbidden } from 'next/navigation';
import { adminSections, getDashboardAccess } from '@/features/dashboard/access';
import { EVENT_READ_PERMISSION, eventRights } from './permissions';
import type { EventRights } from './types';

/**
 * What the visitor may do with events, for the dashboard pages. Null while the dashboard layout
 * shows its own answer (signed out, unavailable); a 403 for an admin of other sections. The API
 * checks the permission and the section again on every request.
 */
export async function requireEventAccess(
  needs?: keyof EventRights,
): Promise<EventRights | null> {
  const access = await getDashboardAccess();
  if (access.status !== 'granted') return null;
  const { permissions } = access.session;
  const sections = adminSections(access.session);
  const rights = eventRights(permissions);
  if (
    !permissions.includes(EVENT_READ_PERMISSION) ||
    (sections !== null && !sections.includes('EVENTS')) ||
    (needs && !rights[needs])
  ) {
    forbidden();
  }
  return rights;
}
