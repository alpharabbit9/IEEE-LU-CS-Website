'use client';

import { Download, UserCheck, Users } from 'lucide-react';
import { useState } from 'react';
import { EmptyList } from '@/components/shared/empty-list';
import { Pagination } from '@/components/shared/pagination';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { buttonClassName } from '@/components/ui/button';
import { CARD } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from '@/components/ui/table';

import { BackLink } from '@/components/ui/text-link';
import { ToastProvider } from '@/components/ui/toast';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { PROXY_PREFIX } from '@/lib/api/browser-client';
import { formatWhen } from '@/lib/dates';
import { cn } from '@/lib/utils';
import { useEvent, useRegistrations } from '../../hooks/use-events';
import { FIELD_LABELS } from '../../registration-form';
import type {
  AdminEvent,
  RegistrationFieldKey,
  RegistrationQuery,
  RegistrationRow,
} from '../../types';
import { ConfirmAttendance } from './confirm-attendance';
import {
  SelectAll,
  type Selection,
  SelectRow,
  useSelection,
} from './selection';
import { RegistrationStatusBadge } from '../registration-status-badge';

interface RegistrationsViewProps {
  eventId: string;
  /** May turn a registration into a participation (EVT-18). */
  canConfirm: boolean;
}

/** `/dashboard/events/[id]/registrations` (EVT-17, ADM-03). */
export function RegistrationsView(props: RegistrationsViewProps) {
  return (
    <ToastProvider>
      <Registrations {...props} />
    </ToastProvider>
  );
}

function Registrations({ eventId, canConfirm }: RegistrationsViewProps) {
  const selection = useSelection();
  const [query, setQuery] = useState<RegistrationQuery>({
    search: '',
    who: '',
    sort: 'newest',
    page: 1,
  });
  const search = useDebouncedValue(query.search);
  const { data: event } = useEvent(eventId);
  const { data, isPending, isError } = useRegistrations(eventId, {
    ...query,
    search,
  });
  const change = (next: Partial<RegistrationQuery>) => {
    // What is selected is always what is on screen.
    selection.clear();
    setQuery((current) => ({ ...current, page: 1, ...next }));
  };

  return (
    <div className="flex flex-col gap-lg">
      <BackLink href={`/dashboard/events/${eventId}`}>
        {event ? event.title : 'The event'}
      </BackLink>
      <div className="flex flex-col gap-md sm:flex-row sm:items-start sm:justify-between">
        <div className="flex flex-col gap-sm">
          <h1 className="type-h1 text-primary">Registrations</h1>
          {event && <Summary event={event} />}
        </div>
        {event && event.registration.registeredCount > 0 && (
          <a
            href={`${PROXY_PREFIX}/admin/events/${eventId}/registrations/export`}
            download
            className={buttonClassName('secondary', 'shrink-0')}
          >
            <Download aria-hidden strokeWidth={1.5} className="size-5" />
            Download as a spreadsheet
          </a>
        )}
      </div>

      <div
        role="search"
        aria-label="Filter registrations"
        className={cn(CARD, 'grid gap-md p-md sm:grid-cols-3')}
      >
        <div className="flex flex-col gap-xs">
          <Label htmlFor="registrations-search">Name, email or ID</Label>
          <Input
            id="registrations-search"
            type="search"
            autoComplete="off"
            maxLength={100}
            value={query.search}
            onChange={({ target }) => change({ search: target.value })}
          />
        </div>
        <div className="flex flex-col gap-xs">
          <Label htmlFor="registrations-who">Show</Label>
          <NativeSelect
            id="registrations-who"
            value={query.who}
            onChange={({ target }) =>
              change({ who: target.value as RegistrationQuery['who'] })
            }
          >
            <option value="">Everyone</option>
            <option value="member">Signed-in members</option>
            <option value="guest">Everyone else</option>
          </NativeSelect>
        </div>
        <div className="flex flex-col gap-xs">
          <Label htmlFor="registrations-sort">Sort by</Label>
          <NativeSelect
            id="registrations-sort"
            value={query.sort}
            onChange={({ target }) =>
              change({ sort: target.value as RegistrationQuery['sort'] })
            }
          >
            <option value="newest">Latest first</option>
            <option value="oldest">Earliest first</option>
            <option value="name">Name</option>
          </NativeSelect>
        </div>
      </div>

      {isPending && (
        <div className="flex flex-col gap-sm">
          <span className="sr-only" role="status">
            Loading registrations…
          </span>
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-16 w-full" />
        </div>
      )}
      {isError && (
        <Alert variant="error">
          We could not load the registrations. Try again in a moment.
        </Alert>
      )}
      {data?.total === 0 && (
        <EmptyList icon={Users}>
          {search || query.who
            ? 'Nobody matches these filters.'
            : 'Nobody has registered yet.'}
        </EmptyList>
      )}
      {data && data.items.length > 0 && (
        <>
          {canConfirm && (
            <ConfirmAttendance eventId={eventId} selection={selection} />
          )}
          <RegistrationsTable
            rows={data.items}
            selection={canConfirm ? selection : null}
          />
          <Pagination
            page={data.page}
            pageSize={data.pageSize}
            total={data.total}
            noun="registrations"
            onPageChange={(page) => change({ page })}
          />
        </>
      )}
    </div>
  );
}

function Summary({ event }: { event: AdminEvent }) {
  const { registeredCount, capacity, status } = event.registration;
  return (
    <div className="flex flex-wrap items-center gap-sm type-body text-secondary">
      <span className="tabular-nums">
        {capacity === null
          ? `${registeredCount} registered`
          : `${registeredCount} of ${capacity} places taken`}
      </span>
      {status && <RegistrationStatusBadge status={status} />}
    </div>
  );
}

const DETAILS: Exclude<RegistrationFieldKey, 'name' | 'email'>[] = [
  'studentId',
  'department',
  'batch',
  'phone',
];

function RegistrationsTable({
  rows,
  selection,
}: {
  rows: RegistrationRow[];
  selection: Selection | null;
}) {
  return (
    <Table label="Registrations">
      <TableHead>
        <TableRow>
          {selection && (
            <TableHeaderCell>
              <SelectAll rows={rows} selection={selection} />
            </TableHeaderCell>
          )}
          <TableHeaderCell>Person</TableHeaderCell>
          {DETAILS.map((key) => (
            <TableHeaderCell key={key}>{FIELD_LABELS[key]}</TableHeaderCell>
          ))}
          <TableHeaderCell>Registered</TableHeaderCell>
          <TableHeaderCell>Took part as</TableHeaderCell>
        </TableRow>
      </TableHead>
      <TableBody>
        {rows.map((row) => (
          <TableRow key={row.id}>
            {selection && (
              <TableCell>
                <SelectRow id={row.id} name={row.name} selection={selection} />
              </TableCell>
            )}
            <TableCell>
              <span className="flex min-w-56 flex-col items-start">
                <span className="flex flex-wrap items-center gap-sm font-medium text-primary">
                  {row.name}
                  {row.memberId && (
                    <Badge variant="accent">
                      <UserCheck
                        aria-hidden
                        strokeWidth={1.5}
                        className="size-3"
                      />
                      Member
                    </Badge>
                  )}
                </span>
                <span className="type-small break-all text-secondary">
                  {row.email}
                </span>
              </span>
            </TableCell>
            {DETAILS.map((key) => (
              <TableCell key={key}>
                {row[key] ?? <span className="sr-only">Not given</span>}
              </TableCell>
            ))}
            <TableCell className="whitespace-nowrap">
              {formatWhen(row.registeredAt)}
            </TableCell>
            <TableCell>
              {row.confirmedRoles.join(', ') || (
                <span className="text-muted">Not confirmed</span>
              )}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
