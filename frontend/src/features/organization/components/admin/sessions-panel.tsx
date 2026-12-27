'use client';

import { CalendarPlus, Pencil, Trash2 } from 'lucide-react';
import { ConfirmDialog } from '@/components/shared/confirm-dialog';
import { EmptyList } from '@/components/shared/empty-list';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { CARD } from '@/components/ui/card';
import { TextLink } from '@/components/ui/text-link';
import { useNotify } from '@/components/ui/toast';
import { formatDay } from '@/lib/dates';
import { cn } from '@/lib/utils';
import { committeeErrorMessage } from '../../error-messages';
import { useChangeCommittee } from '../../hooks/use-committee';
import type { Session } from '../../types';
import { SessionDialog } from './session-dialog';

/** Committee years, and which one is running. */
export function SessionsPanel({ sessions }: { sessions: Session[] }) {
  return (
    <div className="flex flex-col gap-lg">
      <div className="flex flex-wrap items-center justify-between gap-md">
        <p className="max-w-[65ch] type-body text-secondary">
          The current session is the one the team page opens with.
        </p>
        <SessionDialog
          trigger={
            <Button>
              <CalendarPlus aria-hidden strokeWidth={1.5} className="size-5" />
              Add a session
            </Button>
          }
        />
      </div>
      {sessions.length === 0 ? (
        <EmptyList icon={CalendarPlus}>There are no sessions yet.</EmptyList>
      ) : (
        <ul className={cn(CARD, 'flex flex-col divide-y divide-border px-lg')}>
          {sessions.map((session) => (
            <SessionRow key={session.id} session={session} />
          ))}
        </ul>
      )}
    </div>
  );
}

function SessionRow({ session }: { session: Session }) {
  const { id, name, startDate, endDate, isCurrent, positionCount } = session;
  const change = useChangeCommittee();
  const notify = useNotify();
  return (
    <li className="flex flex-wrap items-center gap-md py-md">
      <span className="flex min-w-48 flex-1 flex-col">
        <span className="flex flex-wrap items-center gap-sm type-body font-medium text-primary tabular-nums">
          {name}
          {isCurrent && <Badge variant="success">Current session</Badge>}
        </span>
        <span className="type-small text-secondary">
          {formatDay(startDate)} to {formatDay(endDate)} ·{' '}
          {positionCount === 1 ? '1 position' : `${positionCount} positions`}
        </span>
        {positionCount > 0 && (
          <span className="type-small">
            <TextLink href={`/team/${name}`}>View public page</TextLink>
          </span>
        )}
      </span>
      <span className="flex flex-wrap gap-xs">
        {!isCurrent && (
          <ConfirmDialog
            trigger={
              <Button variant="secondary" aria-label={`Make ${name} current`}>
                Make current
              </Button>
            }
            title={`Make ${name} the current session?`}
            text="The team page shows its committee from now on. Positions of the session before stay as they are until you end them."
            confirm="Make current"
            errorMessage={committeeErrorMessage}
            onConfirm={async () => {
              await change.mutateAsync({
                path: `/sessions/${id}/current`,
                method: 'POST',
              });
              notify('Current session changed', name);
            }}
          />
        )}
        <SessionDialog
          session={session}
          trigger={
            <Button
              variant="ghost"
              size="icon"
              aria-label={`Change the dates of ${name}`}
            >
              <Pencil aria-hidden strokeWidth={1.5} className="size-5" />
            </Button>
          }
        />
        {positionCount === 0 && (
          <ConfirmDialog
            trigger={
              <Button variant="ghost" size="icon" aria-label={`Delete ${name}`}>
                <Trash2 aria-hidden strokeWidth={1.5} className="size-5" />
              </Button>
            }
            title={`Delete ${name}?`}
            text="It has no positions, so nothing else changes."
            confirm="Delete"
            destructive
            errorMessage={committeeErrorMessage}
            onConfirm={async () => {
              await change.mutateAsync({
                path: `/sessions/${id}`,
                method: 'DELETE',
              });
              notify('Session deleted', name);
            }}
          />
        )}
      </span>
    </li>
  );
}
