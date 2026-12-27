import type { Metadata } from 'next';
import { RegistrationsView } from '@/features/events/components/admin/registrations-view';
import { requireEventAccess } from '@/features/events/event-access';

export const metadata: Metadata = {
  title: 'Registrations',
};

/** EVT-17, ADM-03. */
export default async function EventRegistrationsPage({
  params,
}: PageProps<'/dashboard/events/[id]/registrations'>) {
  const rights = await requireEventAccess('canReadRegistrations');
  return (
    rights && (
      <RegistrationsView
        eventId={(await params).id}
        canConfirm={rights.canManageParticipants}
      />
    )
  );
}
