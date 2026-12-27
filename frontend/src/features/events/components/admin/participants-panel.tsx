'use client';

import { Trash2, UserPlus, Users } from 'lucide-react';
import { useState } from 'react';
import { ConfirmDialog } from '@/components/shared/confirm-dialog';
import { EmptyList } from '@/components/shared/empty-list';
import { Pagination } from '@/components/shared/pagination';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { CARD } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from '@/components/ui/table';

import { TextLink } from '@/components/ui/text-link';
import { useNotify } from '@/components/ui/toast';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { cn } from '@/lib/utils';
import { eventErrorMessage } from '../../error-messages';
import {
  useChangeEvents,
  useEventOptions,
  useParticipations,
} from '../../hooks/use-events';
import type {
  AdminEvent,
  ParticipationQuery,
  ParticipationRow,
} from '../../types';
import { AddParticipantsDialog } from './add-participants-dialog';
import { RoleAction } from './role-action';
import {
  SelectAll,
  type Selection,
  SelectRow,
  useSelection,
} from './selection';

/** EVT-12, EVT-18..23: who took part in the event, and how. */
export function ParticipantsPanel({ event }: { event: AdminEvent }) {
  const selection = useSelection();
  const [query, setQuery] = useState<ParticipationQuery>({
    search: '',
    role: '',
    page: 1,
  });
  const search = useDebouncedValue(query.search);
  const { data, isPending, isError } = useParticipations(event.id, {
    ...query,
    search,
  });
  const roles = useEventOptions().data?.participationRoles ?? [];
  const change = useChangeEvents();
  const notify = useNotify();
  const filter = (next: Partial<ParticipationQuery>) => {
    selection.clear();
    setQuery((current) => ({ ...current, page: 1, ...next }));
  };

  return (
    <section className={cn(CARD, 'flex flex-col gap-lg p-lg')}>
      <div className="flex flex-wrap items-start justify-between gap-md">
        <div className="flex max-w-[65ch] flex-col gap-xs">
          <h2 className="type-h3 text-primary">Participants</h2>
          <p className="type-body text-secondary">
            What you confirm here appears in the journey of a member. To confirm
            people who signed up, open{' '}
            <TextLink href={`/dashboard/events/${event.id}/registrations`}>
              the registrations
            </TextLink>
            .
          </p>
        </div>
        <AddParticipantsDialog
          event={event}
          trigger={
            <Button>
              <UserPlus aria-hidden strokeWidth={1.5} className="size-5" />
              Add people
            </Button>
          }
        />
      </div>

      <ShowNames event={event} />

      <div
        role="search"
        aria-label="Filter participants"
        className="grid gap-md sm:grid-cols-2"
      >
        <div className="flex flex-col gap-xs">
          <Label htmlFor="participants-search">Name</Label>
          <Input
            id="participants-search"
            type="search"
            autoComplete="off"
            maxLength={100}
            value={query.search}
            onChange={({ target }) => filter({ search: target.value })}
          />
        </div>
        <div className="flex flex-col gap-xs">
          <Label htmlFor="participants-role">Took part as</Label>
          <NativeSelect
            id="participants-role"
            value={query.role}
            onChange={({ target }) => filter({ role: target.value })}
          >
            <option value="">Any role</option>
            {roles.map(({ code, name }) => (
              <option key={code} value={code}>
                {name}
              </option>
            ))}
          </NativeSelect>
        </div>
      </div>

      {isPending && (
        <div className="flex flex-col gap-sm">
          <span className="sr-only" role="status">
            Loading participants…
          </span>
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-16 w-full" />
        </div>
      )}
      {isError && (
        <Alert variant="error">
          We could not load the participants. Try again in a moment.
        </Alert>
      )}
      {data?.total === 0 && (
        <EmptyList icon={Users} isInset>
          {search || query.role
            ? 'Nobody matches these filters.'
            : 'Nobody is confirmed yet.'}
        </EmptyList>
      )}
      {data && data.items.length > 0 && (
        <>
          <RoleAction
            count={selection.ids.size}
            hint="Select people to give them another role."
            action="Change role"
            onRun={async (role) => {
              await change.mutateAsync({
                path: `/${event.id}/participations/role`,
                method: 'PATCH',
                body: {
                  role: role.code,
                  participationIds: [...selection.ids],
                },
              });
              selection.clear();
              notify('Role changed', role.name);
            }}
          />
          <ParticipantsTable
            event={event}
            rows={data.items}
            selection={selection}
          />
          <Pagination
            page={data.page}
            pageSize={data.pageSize}
            total={data.total}
            noun="participants"
            onPageChange={(page) => filter({ page })}
          />
        </>
      )}
    </section>
  );
}

/** EVT-12. Saved at once: it is one switch, not a form. */
function ShowNames({ event }: { event: AdminEvent }) {
  const change = useChangeEvents();
  const notify = useNotify();
  const [error, setError] = useState<string | null>(null);
  const set = async (showParticipants: boolean) => {
    setError(null);
    try {
      await change.mutateAsync({
        path: `/${event.id}`,
        method: 'PATCH',
        body: { showParticipants },
      });
      notify(
        showParticipants ? 'Names are shown' : 'Names are hidden',
        event.title,
      );
    } catch (caught) {
      setError(eventErrorMessage(caught));
    }
  };
  return (
    <div className="flex flex-col gap-xs">
      <label className="flex items-center gap-sm self-start type-body font-medium text-primary">
        <Switch
          checked={event.showParticipants}
          disabled={change.isPending}
          onCheckedChange={set}
        />
        Name them on the event page
      </label>
      <p className="type-small text-muted">
        Only members with a public profile are named. The number of people is
        always shown.
      </p>
      <div aria-live="polite" className="empty:hidden">
        {error && <Alert variant="error">{error}</Alert>}
      </div>
    </div>
  );
}

function ParticipantsTable({
  event,
  rows,
  selection,
}: {
  event: AdminEvent;
  rows: ParticipationRow[];
  selection: Selection;
}) {
  const change = useChangeEvents();
  const notify = useNotify();
  return (
    <Table label="Participants">
      <TableHead>
        <TableRow>
          <TableHeaderCell>
            <SelectAll rows={rows} selection={selection} />
          </TableHeaderCell>
          <TableHeaderCell>Person</TableHeaderCell>
          <TableHeaderCell>Took part as</TableHeaderCell>
          <TableHeaderCell>
            <span className="sr-only">Actions</span>
          </TableHeaderCell>
        </TableRow>
      </TableHead>
      <TableBody>
        {rows.map((row) => (
          <TableRow key={row.id}>
            <TableCell>
              <SelectRow id={row.id} name={row.name} selection={selection} />
            </TableCell>
            <TableCell>
              <span className="flex min-w-48 flex-col items-start">
                <span className="font-medium text-primary">{row.name}</span>
                <span className="type-small break-all text-secondary">
                  {row.memberId ? 'Member' : (row.email ?? 'Guest')}
                </span>
              </span>
            </TableCell>
            <TableCell>
              <Badge variant="neutral">{row.role.name}</Badge>
            </TableCell>
            <TableCell className="text-right">
              <ConfirmDialog
                trigger={
                  <Button
                    variant="ghost"
                    aria-label={`Remove ${row.name}, ${row.role.name}`}
                  >
                    <Trash2 aria-hidden strokeWidth={1.5} className="size-5" />
                  </Button>
                }
                title={`Remove ${row.name}?`}
                text={`The record as ${row.role.name} at this event goes away, also from their journey.`}
                confirm="Remove"
                destructive
                errorMessage={eventErrorMessage}
                onConfirm={async () => {
                  await change.mutateAsync({
                    path: `/${event.id}/participations/${row.id}`,
                    method: 'DELETE',
                  });
                  selection.toggle([row.id], false);
                  notify('Participant removed', row.name);
                }}
              />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
