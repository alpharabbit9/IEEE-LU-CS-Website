'use client';

import { CalendarDays, Plus, Tags } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { EmptyList } from '@/components/shared/empty-list';
import { PageHeader } from '@/components/shared/page-header';
import { Pagination } from '@/components/shared/pagination';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { buttonClassName } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from '@/components/ui/table';
import { TextLink } from '@/components/ui/text-link';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { eventWhen } from '@/lib/dates';
import { useEvents } from '../../hooks/use-events';
import type { AdminEventRow, EventQuery, EventRights } from '../../types';
import { EventStatusBadge } from '../event-status-badge';
import { EventsToolbar } from './events-toolbar';

const START: EventQuery = {
  search: '',
  status: '',
  categoryId: '',
  year: '',
  view: 'live',
  sort: 'start_desc',
  page: 1,
};

/** `/dashboard/events` (ADM-01, ADM-03). */
export function EventsView({ rights }: { rights: EventRights }) {
  const [query, setQuery] = useState(START);
  const search = useDebouncedValue(query.search);
  const { data, isPending, isError } = useEvents({ ...query, search });
  const change = (next: Partial<EventQuery>) =>
    setQuery((current) => ({ ...current, page: 1, ...next }));
  const filtered = Boolean(
    search ||
    query.status ||
    query.categoryId ||
    query.year ||
    query.view !== 'live',
  );

  return (
    <div className="flex flex-col gap-lg">
      <PageHeader
        title="Events"
        action={
          <>
            {' '}
            {rights.canManageCategories && (
              <Link
                href="/dashboard/events/categories"
                className={buttonClassName('secondary')}
              >
                <Tags aria-hidden strokeWidth={1.5} className="size-5" />
                Categories
              </Link>
            )}
            {rights.canCreate && (
              <Link
                href="/dashboard/events/new"
                className={buttonClassName('primary')}
              >
                <Plus aria-hidden strokeWidth={1.5} className="size-5" />
                Add an event
              </Link>
            )}
          </>
        }
      >
        Published events appear on the public{' '}
        <TextLink href="/events">events page</TextLink>.
      </PageHeader>

      <EventsToolbar query={query} onChange={change} />

      {isPending && (
        <div className="flex flex-col gap-sm">
          <span className="sr-only" role="status">
            Loading events…
          </span>
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-16 w-full" />
        </div>
      )}
      {isError && (
        <Alert variant="error">
          We could not load the events. Try again in a moment.
        </Alert>
      )}
      {data?.total === 0 && (
        <EmptyList icon={CalendarDays}>
          {filtered ? 'No events match these filters.' : 'No events yet.'}
        </EmptyList>
      )}
      {data && data.items.length > 0 && (
        <>
          <EventsTable events={data.items} />
          <Pagination
            page={data.page}
            pageSize={data.pageSize}
            total={data.total}
            noun="events"
            onPageChange={(page) => change({ page })}
          />
        </>
      )}
    </div>
  );
}

function EventsTable({ events }: { events: AdminEventRow[] }) {
  return (
    <Table label="Events">
      <TableHead>
        <TableRow>
          <TableHeaderCell>Title</TableHeaderCell>
          <TableHeaderCell>Date</TableHeaderCell>
          <TableHeaderCell>Category</TableHeaderCell>
          <TableHeaderCell>Status</TableHeaderCell>
          <TableHeaderCell>On the website</TableHeaderCell>
        </TableRow>
      </TableHead>
      <TableBody>
        {events.map((event) => (
          <TableRow key={event.id}>
            <TableCell>
              <div className="min-w-56">
                <TextLink href={`/dashboard/events/${event.id}`}>
                  {event.title}
                </TextLink>
              </div>
            </TableCell>
            <TableCell className="whitespace-nowrap">
              {eventWhen(event.startAt, event.startAt).date}
            </TableCell>
            <TableCell>{event.category.name}</TableCell>
            <TableCell>
              <EventStatusBadge status={event.status} />
            </TableCell>
            <TableCell>
              <PublicationBadge event={event} />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

export function PublicationBadge({
  event,
}: {
  event: Pick<AdminEventRow, 'deletedAt' | 'publishedAt'>;
}) {
  if (event.deletedAt) return <Badge>Archived</Badge>;
  if (event.publishedAt) return <Badge variant="success">Published</Badge>;
  return <Badge variant="warning">Draft</Badge>;
}
