'use client';

import { useRouter } from 'next/navigation';
import { PageHeader } from '@/components/shared/page-header';

import { BackLink } from '@/components/ui/text-link';
import { EventForm } from './event-form';

/** `/dashboard/events/new`. */
export function NewEventView() {
  const router = useRouter();
  return (
    <div className="flex max-w-224 flex-col gap-lg">
      <BackLink href="/dashboard/events">All events</BackLink>
      <PageHeader title="Add an event">
        It starts as a draft that only admins can see. Speakers come next, and
        you publish it when it is ready.
      </PageHeader>
      <EventForm onSaved={({ id }) => router.push(`/dashboard/events/${id}`)} />
    </div>
  );
}
