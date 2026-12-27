import type { EventRights } from './types';

/** Codes seeded by the backend (Phase 20). They shape the UI; the API is what enforces them. */
export const EVENT_READ_PERMISSION = 'event.read';

export function eventRights(permissions: readonly string[]): EventRights {
  const has = (code: string) => permissions.includes(code);
  return {
    canCreate: has('event.create'),
    canUpdate: has('event.update'),
    canPublish: has('event.publish'),
    canArchive: has('event.archive'),
    canManageCategories: has('event.category.manage'),
    canReadRegistrations: has('event.registration.read'),
    canManageParticipants: has('event.participation.manage'),
  };
}
