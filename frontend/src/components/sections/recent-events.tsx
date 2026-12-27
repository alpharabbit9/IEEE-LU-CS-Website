'use client';

import { Reveal } from '@/components/shared/reveal';
import { Tabs, TabsList, TabsPanel, TabsTab } from '@/components/ui/tabs';
import { EVENT_STATUS_LABELS } from '@/features/events/components/event-status-badge';
import { EventCard } from '@/features/events/components/public/event-card';
import type { EventCard as Event, EventStatus } from '@/features/events/types';
import { SectionHeading } from './section-heading';

/** HOME-05: a few events per status, starting with whatever is most current. */
export function RecentEvents({
  groups,
}: {
  groups: { status: EventStatus; events: Event[] }[];
}) {
  const filled = groups.filter(({ events }) => events.length > 0);
  if (filled.length === 0) return null;
  return (
    <section className="page-container flex flex-col gap-xl">
      <SectionHeading
        title="Events"
        links={[{ href: '/events', label: 'All events' }]}
      />
      <Tabs defaultValue={filled[0].status} className="flex flex-col gap-lg">
        <TabsList aria-label="Events by status">
          {filled.map(({ status }) => (
            <TabsTab key={status} value={status}>
              {EVENT_STATUS_LABELS[status]}
            </TabsTab>
          ))}
        </TabsList>
        {filled.map(({ status, events }) => (
          <TabsPanel key={status} value={status}>
            <ul className="grid gap-lg sm:grid-cols-2 lg:grid-cols-3">
              {events.map((event, index) => (
                <Reveal
                  as="li"
                  key={event.slug}
                  index={index}
                  className="flex min-w-0"
                >
                  <EventCard event={event} headingLevel="h3" />
                </Reveal>
              ))}
            </ul>
          </TabsPanel>
        ))}
      </Tabs>
    </section>
  );
}
