'use client';

import { CalendarPlus, Network, UserPlus } from 'lucide-react';
import { useState } from 'react';
import { EmptyList } from '@/components/shared/empty-list';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import { Skeleton } from '@/components/ui/skeleton';

import { usePositions } from '../../hooks/use-committee';
import type { Organization } from '../../types';
import { EndDialog } from './end-dialog';
import { PositionDialog } from './position-dialog';
import { PositionsTable } from './positions-table';
import { SessionDialog } from './session-dialog';

/** One committee: who serves, who served, and the handover to the next. */
export function PositionsPanel({
  organization,
}: {
  organization: Organization;
}) {
  const { sessions } = organization;
  const [chosen, setChosen] = useState<string | null>(null);
  const session =
    sessions.find(({ id }) => id === chosen) ??
    sessions.find(({ isCurrent }) => isCurrent) ??
    sessions[0];
  if (!session) return <FirstSession />;
  return (
    <div className="flex flex-col gap-lg">
      <div className="flex flex-col gap-md sm:flex-row sm:flex-wrap sm:items-end sm:justify-between">
        <div className="flex items-end gap-md">
          <div className="flex flex-col gap-xs">
            <Label htmlFor="committee-session">Session</Label>
            <NativeSelect
              id="committee-session"
              value={session.id}
              onChange={({ target }) => setChosen(target.value)}
            >
              {sessions.map(({ id, name }) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </NativeSelect>
          </div>
          {session.isCurrent && (
            <Badge variant="success" className="mb-sm">
              Current session
            </Badge>
          )}
        </div>
        <div className="flex flex-wrap gap-sm">
          {session.openCount > 0 && (
            <EndDialog
              path={`/sessions/${session.id}/end-positions`}
              title={`End all positions of ${session.name}?`}
              text={`${session.openCount === 1 ? '1 position ends' : `${session.openCount} positions end`} on the day you choose. The records stay in the history.`}
              confirm="End all positions"
              suggestedDate={session.endDate}
              trigger={<Button variant="secondary">End all positions</Button>}
            />
          )}
          <PositionDialog
            organization={organization}
            session={session}
            trigger={
              <Button>
                <UserPlus aria-hidden strokeWidth={1.5} className="size-5" />
                Assign a position
              </Button>
            }
          />
        </div>
      </div>
      <Committee organization={organization} sessionId={session.id} />
    </div>
  );
}

function Committee({
  organization,
  sessionId,
}: {
  organization: Organization;
  sessionId: string;
}) {
  const { data, isPending, isError } = usePositions({ sessionId });
  if (isPending) return <Skeleton className="h-64 w-full" />;
  if (isError) {
    return (
      <Alert variant="error">
        We could not load the positions. Try again in a moment.
      </Alert>
    );
  }
  if (data.items.length === 0) {
    return (
      <EmptyList icon={Network}>
        Nobody has a position in this session yet. Assign the first one.
      </EmptyList>
    );
  }
  const open = data.items.filter(({ endDate }) => endDate === null);
  const ended = data.items.filter(({ endDate }) => endDate !== null);
  return (
    <div className="flex flex-col gap-xl">
      {open.length > 0 && (
        <section className="flex flex-col gap-md">
          <h2 className="type-h3 text-primary">In office</h2>
          <PositionsTable
            label="Positions held now"
            positions={open}
            organization={organization}
          />
        </section>
      )}
      {ended.length > 0 && (
        <section className="flex flex-col gap-md">
          <h2 className="type-h3 text-primary">Ended</h2>
          <PositionsTable
            label="Positions that ended"
            positions={ended}
            organization={organization}
          />
        </section>
      )}
    </div>
  );
}

function FirstSession() {
  return (
    <EmptyList
      icon={Network}
      action={
        <SessionDialog
          trigger={
            <Button>
              <CalendarPlus aria-hidden strokeWidth={1.5} className="size-5" />
              Add the first session
            </Button>
          }
        />
      }
    >
      Start with a session, the year a committee serves. Then assign its
      positions.
    </EmptyList>
  );
}
