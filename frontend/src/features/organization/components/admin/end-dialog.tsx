'use client';

import { type ReactElement, useState } from 'react';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import {
  AlertDialog,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
  AlertDialogTrigger,
  DialogFooter,
} from '@/components/ui/dialog';
import { FormField } from '@/components/ui/form';
import { useNotify } from '@/components/ui/toast';
import { chapterToday } from '@/lib/dates';
import { committeeErrorMessage } from '../../error-messages';
import { useChangeCommittee } from '../../hooks/use-committee';

interface EndProps {
  /** Takes `{ endDate }`. */
  path: string;
  title: string;
  text: string;
  confirm: string;
  /** Used when it is not in the future. */
  suggestedDate?: string;
  earliest?: string;
}

/** Ends one position, or a whole committee, on a day (MEM-18). */
export function EndDialog({
  trigger,
  ...props
}: EndProps & { trigger: ReactElement }) {
  const [open, setOpen] = useState(false);
  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger render={trigger} />
      <AlertDialogContent>
        <AlertDialogTitle>{props.title}</AlertDialogTitle>
        <AlertDialogDescription>{props.text}</AlertDialogDescription>
        {/* Mounted per opening, so the date starts fresh. */}
        <EndForm {...props} onDone={() => setOpen(false)} />
      </AlertDialogContent>
    </AlertDialog>
  );
}

function EndForm({
  path,
  confirm,
  suggestedDate,
  earliest,
  onDone,
}: EndProps & { onDone: () => void }) {
  const today = chapterToday();
  const [endDate, setEndDate] = useState(
    suggestedDate && suggestedDate < today ? suggestedDate : today,
  );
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
        if (!endDate) {
          setError('Choose the last day.');
          return;
        }
        try {
          await change.mutateAsync({ path, method: 'POST', body: { endDate } });
        } catch (caught) {
          setError(committeeErrorMessage(caught));
          return;
        }
        notify('Ended', 'The history is kept.');
        onDone();
      }}
    >
      <FormField
        name="end-date"
        label="Last day"
        type="date"
        min={earliest}
        max={today}
        value={endDate}
        onChange={({ target }) => setEndDate(target.value)}
      />
      <div aria-live="polite" className="empty:hidden">
        {error && <Alert variant="error">{error}</Alert>}
      </div>
      <DialogFooter>
        <AlertDialogClose render={<Button variant="secondary" />}>
          Cancel
        </AlertDialogClose>
        <Button type="submit" loading={change.isPending}>
          {change.isPending ? 'One moment…' : confirm}
        </Button>
      </DialogFooter>
    </form>
  );
}
