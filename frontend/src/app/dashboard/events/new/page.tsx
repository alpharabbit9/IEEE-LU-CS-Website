import type { Metadata } from 'next';
import { NewEventView } from '@/features/events/components/admin/new-event-view';
import { requireEventAccess } from '@/features/events/event-access';

export const metadata: Metadata = {
  title: 'Add an event',
};

export default async function NewEventPage() {
  return (await requireEventAccess('canCreate')) && <NewEventView />;
}
