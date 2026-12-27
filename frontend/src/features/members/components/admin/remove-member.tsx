'use client';

import { useState } from 'react';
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
import { memberErrorMessage } from '../../error-messages';
import { useChangeMember } from '../../hooks/use-members';
import type { AdminMember } from '../../types';

/** Removes after a question; restores at once, because that takes nothing away (ADM-05). */
export function RemoveMember({ member }: { member: AdminMember }) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const change = useChangeMember();
  const notify = useNotify();
  const { id, fullName, hasAccount, deletedAt } = member;

  const run = async (kind: 'remove' | 'restore') => {
    setError(null);
    try {
      await change.mutateAsync({ kind, id });
      notify(
        kind === 'remove' ? 'Member removed' : 'Member restored',
        fullName,
      );
      setOpen(false);
    } catch (caught) {
      setError(memberErrorMessage(caught));
    }
  };
  const problem = (
    <div aria-live="polite" className="empty:hidden">
      {error && <Alert variant="error">{error}</Alert>}
    </div>
  );

  if (deletedAt) {
    return (
      <div className="flex flex-col items-start gap-sm">
        <Button loading={change.isPending} onClick={() => run('restore')}>
          {change.isPending ? 'Restoring…' : 'Restore member'}
        </Button>
        {problem}
      </div>
    );
  }
  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setError(null);
      }}
    >
      <AlertDialogTrigger render={<Button variant="destructive" />}>
        Remove
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogTitle>Remove {fullName}?</AlertDialogTitle>
        <AlertDialogDescription>
          Their public page closes
          {hasAccount ? ' and they can no longer sign in' : ''}. You can restore
          them later. If they left or graduated, change their status instead.
        </AlertDialogDescription>
        {problem}
        <DialogFooter>
          <AlertDialogClose render={<Button variant="secondary" />}>
            Cancel
          </AlertDialogClose>
          <Button
            variant="destructive"
            loading={change.isPending}
            onClick={() => run('remove')}
          >
            {change.isPending ? 'Removing…' : 'Remove member'}
          </Button>
        </DialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
