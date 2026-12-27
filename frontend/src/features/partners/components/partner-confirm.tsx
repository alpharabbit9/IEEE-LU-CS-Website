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
import { useNotify } from '@/components/ui/toast';
import { partnerErrorMessage } from '../error-messages';
import { useChangePartner } from '../hooks/use-partners';
import { GROUPS } from '../partner-text';
import type { AdminPartner, PartnerGroup } from '../types';

const COPY = {
  archive: {
    title: (name: string) => `End the partnership with “${name}”?`,
    text: (many: string) =>
      `It moves to “Past ${many}” on the public page, with today as its last day. To undo this, edit it and clear the end date.`,
    confirm: 'End partnership',
    done: 'Partnership ended',
    variant: 'primary',
  },
  remove: {
    title: (name: string) => `Remove “${name}”?`,
    text: () =>
      'It disappears from the website, and you can restore it here later. If the partnership has ended, choose “End partnership” instead, so it stays in the history.',
    confirm: 'Remove',
    done: 'Removed',
    variant: 'destructive',
  },
} as const;

/** Asks before a partner leaves the current list; neither choice destroys anything (SPO-04). */
export function PartnerConfirm({
  kind,
  partner,
  group,
  trigger,
}: {
  kind: keyof typeof COPY;
  partner: AdminPartner;
  group: PartnerGroup;
  trigger: ReactElement;
}) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const change = useChangePartner();
  const notify = useNotify();
  const copy = COPY[kind];

  const onConfirm = async () => {
    setError(null);
    try {
      await change.mutateAsync({ kind, id: partner.id });
      notify(copy.done, partner.name);
      setOpen(false);
    } catch (caught) {
      setError(partnerErrorMessage(caught));
    }
  };

  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setError(null);
      }}
    >
      <AlertDialogTrigger render={trigger} />
      <AlertDialogContent>
        <AlertDialogTitle>{copy.title(partner.name)}</AlertDialogTitle>
        <AlertDialogDescription>
          {copy.text(GROUPS[group].many)}
        </AlertDialogDescription>
        <div aria-live="polite">
          {error && <Alert variant="error">{error}</Alert>}
        </div>
        <DialogFooter>
          <AlertDialogClose render={<Button variant="secondary" />}>
            Cancel
          </AlertDialogClose>
          <Button
            variant={copy.variant}
            loading={change.isPending}
            onClick={onConfirm}
          >
            {change.isPending ? 'Saving…' : copy.confirm}
          </Button>
        </DialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
