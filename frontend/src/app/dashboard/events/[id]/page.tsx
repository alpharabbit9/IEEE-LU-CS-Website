import type { Metadata } from 'next';
import { EventDetailView } from '@/features/events/components/admin/event-detail-view';
import { requireEventAccess } from '@/features/events/event-access';

export const metadata: Metadata = {
  title: 'Event',
};

export default async function DashboardEventPage({
  params,
}: PageProps<'/dashboard/events/[id]'>) {
  const rights = await requireEventAccess();
  return rights && <EventDetailView id={(await params).id} rights={rights} />;
}
