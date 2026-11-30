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
import { adminErrorMessage } from '../error-messages';
import { useRemoveRole } from '../hooks/use-admin-accounts';
import { roleLabel, withArticle } from '../roles';
import type { AdminAccount, AdminRole } from '../types';

interface RemoveRoleDialogProps {
  account: AdminAccount;
  role: AdminRole;
  /** The signed-in Super Admin is changing their own access. */
  isSelf: boolean;
}

function consequence(role: AdminRole, isSelf: boolean): string {
  if (isSelf && role === 'SUPER_ADMIN') {
    return 'You will lose access to this page straight away.';
  }
  if (role === 'DEPARTMENT_ADMIN') return 'Their sections are removed as well.';
  return 'They keep their member account.';
}

/** Destructive confirmation before a role is removed (plan.md Phase 06). */
export function RemoveRoleDialog({
  account,
  role,
  isSelf,
}: RemoveRoleDialogProps) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const remove = useRemoveRole(account.id);
  const notify = useNotify();
  const label = roleLabel(role);

  const onOpenChange = (next: boolean) => {
    setOpen(next);
    if (!next) setError(null);
  };

  const confirm = async () => {
    setError(null);
    try {
      await remove.mutateAsync(role);
      notify(
        'Role removed',
        `${account.fullName} is no longer ${withArticle(label)}.`,
      );
      setOpen(false);
      // Without the Super Admin role this page is no longer theirs: the next load shows the 403.
      if (isSelf && role === 'SUPER_ADMIN') window.location.reload();
    } catch (failure) {
      setError(adminErrorMessage(failure));
    }
  };

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogTrigger
        render={
          <Button variant="destructive" className="px-sm py-xs type-small" />
        }
        aria-label={`Remove the ${label} role from ${account.fullName}`}
      >
        Remove
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogTitle>
          Remove the {label} role from {account.fullName}?
        </AlertDialogTitle>
        <AlertDialogDescription>
          {consequence(role, isSelf)}
        </AlertDialogDescription>
        {error && <Alert variant="error">{error}</Alert>}
        <DialogFooter>
          <AlertDialogClose render={<Button variant="secondary" />}>
            Cancel
          </AlertDialogClose>
          <Button
            variant="destructive"
            loading={remove.isPending}
            onClick={confirm}
          >
            {remove.isPending ? 'Removing…' : 'Remove role'}
          </Button>
        </DialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
