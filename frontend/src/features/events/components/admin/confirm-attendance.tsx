'use client';

import { useNotify } from '@/components/ui/toast';
import { useChangeEvents } from '../../hooks/use-events';
import type { ParticipationResult } from '../../types';
import { RoleAction } from './role-action';
import type { Selection } from './selection';

/** EVT-18: registering is not taking part; an admin says who came, and as what. */
export function ConfirmAttendance({
  eventId,
  selection,
}: {
  eventId: string;
  selection: Selection;
}) {
  const change = useChangeEvents<ParticipationResult>();
  const notify = useNotify();
  return (
    <RoleAction
      count={selection.ids.size}
      hint="Select the people who came to the event."
      action="Confirm they took part"
      onRun={async (role) => {
        const result = await change.mutateAsync({
          path: `/${eventId}/participations/from-registrations`,
          method: 'POST',
          body: { role: role.code, registrationIds: [...selection.ids] },
        });
        selection.clear();
        if (!result) return;
        notify(
          result.added === 1
            ? '1 person confirmed'
            : `${result.added} people confirmed`,
          result.skipped > 0
            ? `${result.skipped} already had the role ${role.name}.`
            : `Role: ${role.name}`,
        );
      }}
    />
  );
}
