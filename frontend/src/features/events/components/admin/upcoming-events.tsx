'use client';

import { CalendarDays, CalendarPlus } from 'lucide-react';
import Link from 'next/link';
import { EmptyList } from '@/components/shared/empty-list';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { CARD } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { TEXT_LINK } from '@/components/ui/text-link';
import { formatWhen } from '@/lib/dates';
import { cn } from '@/lib/utils';
import { useEvents } from '../../hooks/use-events';

const SHOWN = 5;

/** The Overview's "Upcoming events" widget (ADM-02): the next ones first, drafts marked. */
export function UpcomingEvents() {
  const { data, isPending, isError } = useEvents({
    search: '',
    status: 'UPCOMING',
    categoryId: '',
    year: '',
    view: 'live',
    sort: 'start_asc',
    page: 1,
  });
  return (
    <section
      aria-labelledby="upcoming-events-heading"
      className={cn(CARD, 'flex flex-col gap-md p-lg')}
    >
      <div className="flex items-baseline justify-between gap-md">
        <h2
          id="upcoming-events-heading"
          className="flex items-center gap-sm type-h3 text-primary"
        >
          <CalendarDays
            aria-hidden
            strokeWidth={1.5}
            className="size-5 text-muted"
          />
          Upcoming events
        </h2>
        <Link
          href="/dashboard/events"
          className={cn(TEXT_LINK, 'type-small shrink-0')}
        >
          View events
        </Link>
      </div>
      {isPending && (
        <div className="flex flex-col gap-sm">
          <span className="sr-only" role="status">
            Loading upcoming events…
          </span>
          <Skeleton className="h-10 w-16" />
          <Skeleton className="h-6 w-full" />
        </div>
      )}
      {isError && (
        <Alert variant="error">
          We could not load the events. Try again in a moment.
        </Alert>
      )}
      {data?.total === 0 && (
        <EmptyList icon={CalendarPlus} isInset>
          No event is planned yet.
        </EmptyList>
      )}
      {data && data.items.length > 0 && (
        <>
          <p className="flex items-baseline gap-sm">
            <span className="type-h1 text-primary tabular-nums">
              {data.total}
            </span>
            <span className="type-body text-secondary">coming up</span>
          </p>
          <ul className="flex flex-col divide-y divide-border">
            {data.items
              .slice(0, SHOWN)
              .map(({ id, title, startAt, publishedAt }) => (
                <li
                  key={id}
                  className="flex items-center justify-between gap-md py-sm last:pb-0"
                >
                  <span className="flex min-w-0 items-center gap-sm">
                    <Link
                      href={`/dashboard/events/${id}`}
                      className="min-w-0 truncate type-small text-primary underline-offset-4 hover:underline"
                    >
                      {title}
                    </Link>
                    {!publishedAt && <Badge>Draft</Badge>}
                  </span>
                  <time
                    dateTime={startAt}
                    className="type-caption whitespace-nowrap text-muted"
                  >
                    {formatWhen(startAt)}
                  </time>
                </li>
              ))}
          </ul>
        </>
      )}
    </section>
  );
}
