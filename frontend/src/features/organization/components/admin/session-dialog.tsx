'use client';

import { type ReactElement, useState } from 'react';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { FormField } from '@/components/ui/form';
import { useNotify } from '@/components/ui/toast';
import { committeeErrorMessage } from '../../error-messages';
import { useChangeCommittee } from '../../hooks/use-committee';
import type { Session } from '../../types';

export function SessionDialog({
  session,
  trigger,
}: {
  session?: Session;
  trigger: ReactElement;
}) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={trigger} />
      <DialogContent>
        <DialogTitle>
          {session ? `Dates of ${session.name}` : 'Add a session'}
        </DialogTitle>
        <DialogDescription>
          The name comes from the years, for example 2026-2027.
        </DialogDescription>
        <SessionForm session={session} onDone={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}

function SessionForm({
  session,
  onDone,
}: {
  session?: Session;
  onDone: () => void;
}) {
  const [startDate, setStartDate] = useState(session?.startDate ?? '');
  const [endDate, setEndDate] = useState(session?.endDate ?? '');
  const [error, setError] = useState<string | null>(null);
  const change = useChangeCommittee();
  const notify = useNotify();
  return (
    <form
      noValidate
      className="flex flex-col gap-md"
      onSubmit={async (event) => {
        event.preventDefault();
        event.stopPropagation();
        setError(null);
        if (!startDate || !endDate) {
          setError('Choose the first and the last day.');
          return;
        }
        if (endDate < startDate) {
          setError('The last day must be after the first day.');
          return;
        }
        try {
          await change.mutateAsync({
            path: session ? `/sessions/${session.id}` : '/sessions',
            method: session ? 'PUT' : 'POST',
            body: { startDate, endDate },
          });
        } catch (caught) {
          setError(committeeErrorMessage(caught));
          return;
        }
        notify(session ? 'Session saved' : 'Session added');
        onDone();
      }}
    >
      <div className="grid gap-md sm:grid-cols-2">
        <FormField
          name="session-start"
          label="First day of the session"
          type="date"
          value={startDate}
          onChange={({ target }) => setStartDate(target.value)}
        />
        <FormField
          name="session-end"
          label="Last day of the session"
          type="date"
          value={endDate}
          onChange={({ target }) => setEndDate(target.value)}
        />
      </div>
      <div aria-live="polite" className="empty:hidden">
        {error && <Alert variant="error">{error}</Alert>}
      </div>
      <DialogFooter>
        <DialogClose render={<Button variant="secondary" />}>
          Cancel
        </DialogClose>
        <Button type="submit" loading={change.isPending}>
          {change.isPending
            ? 'Saving…'
            : session
              ? 'Save changes'
              : 'Add session'}
        </Button>
      </DialogFooter>
    </form>
  );
}
