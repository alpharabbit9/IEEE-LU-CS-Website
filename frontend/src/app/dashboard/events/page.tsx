import type { Metadata } from 'next';
import { EventsView } from '@/features/events/components/admin/events-view';
import { requireEventAccess } from '@/features/events/event-access';

export const metadata: Metadata = {
  title: 'Events',
};

/** ADM-01, ADM-03. */
export default async function DashboardEventsPage() {
  const rights = await requireEventAccess();
  return rights && <EventsView rights={rights} />;
}
