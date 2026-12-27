import { EmptyList } from '@/components/shared/empty-list';
import { pageMetadata } from '@/lib/seo/metadata';
import { CalendarSearch } from 'lucide-react';
import Link from 'next/link';
import { LoadProblem } from '@/components/shared/load-problem';
import { PageHero } from '@/components/shared/page-hero';
import { Reveal } from '@/components/shared/reveal';
import { buttonClassName } from '@/components/ui/button';
import { EventCard } from '@/features/events/components/public/event-card';
import { PeoplePages } from '@/features/members/components/public/people-pages';
import { EventFilters } from '@/features/events/components/public/event-filters';
import {
  eventsHref,
  getEventFilters,
  getEvents,
  readEventQuery,
} from '@/features/events/public-events';

const LEAD = 'Workshops, contests, talks and long nights with good company.';

export const metadata = pageMetadata({
  path: '/events',
  title: 'Events',
  description: LEAD,
});

/** EVT-01, EVT-02, EVT-04, EVT-06. */
export default async function EventsPage({
  searchParams,
}: PageProps<'/events'>) {
  const query = readEventQuery(await searchParams);
  const [events, filters] = await Promise.all([
    getEvents(query),
    getEventFilters(),
  ]);
  const { cursor, ...rest } = query;
  const filtered = Object.values(rest).some(Boolean);

  return (
    <>
      <PageHero title="Events" lead={LEAD} motif="route" />
      {events && filters ? (
        <div className="page-container flex flex-col gap-xl pb-3xl lg:pb-4xl">
          <EventFilters query={query} filters={filters} />
          <p role="status" className="type-small text-secondary">
            {events.total === 1 ? '1 event' : `${events.total} events`}
            {filtered && ' found'}
          </p>
          {events.items.length > 0 ? (
            <ul className="grid gap-lg sm:grid-cols-2 lg:grid-cols-3">
              {events.items.map((event, index) => (
                <Reveal
                  as="li"
                  key={event.slug}
                  index={index % 3}
                  className="flex min-w-0"
                >
                  <EventCard event={event} priority={index === 0} />
                </Reveal>
              ))}
            </ul>
          ) : (
            <EmptyList
              icon={CalendarSearch}
              action={
                filtered && (
                  <Link href="/events" className={buttonClassName('secondary')}>
                    Show all events
                  </Link>
                )
              }
            >
              {filtered
                ? 'No events match these filters.'
                : 'No events to show yet.'}
            </EmptyList>
          )}
          <PeoplePages
            firstHref={cursor && eventsHref(rest)}
            nextHref={
              events.nextCursor &&
              eventsHref({ ...rest, cursor: events.nextCursor })
            }
          />
        </div>
      ) : (
        <LoadProblem>
          The events could not be loaded. Please try again in a moment.
        </LoadProblem>
      )}
    </>
  );
}
