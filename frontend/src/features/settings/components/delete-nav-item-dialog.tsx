'use client';

import { Trash2 } from 'lucide-react';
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
import { settingsErrorMessage } from '../error-messages';
import type { NavigationChange } from '../hooks/use-admin-navigation';
import type { AdminNavItem } from '../types';

interface DeleteNavItemDialogProps {
  item: AdminNavItem;
  submit: (change: NavigationChange) => Promise<unknown>;
}

/** Destructive confirmation. A link holding other links cannot be deleted (ADR 0010 §5). */
export function DeleteNavItemDialog({
  item,
  submit,
}: DeleteNavItemDialogProps) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const notify = useNotify();

  const onConfirm = async () => {
    setError(null);
    setPending(true);
    try {
      await submit({ kind: 'delete', id: item.id });
      notify('Link deleted', `“${item.label}” was removed from the menu.`);
      setOpen(false);
    } catch (caught) {
      setError(settingsErrorMessage(caught));
    } finally {
      setPending(false);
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
      <AlertDialogTrigger
        render={
          <Button
            variant="ghost"
            aria-label={`Delete “${item.label}”`}
            className="px-sm"
          />
        }
      >
        <Trash2 aria-hidden strokeWidth={1.5} className="size-5" />
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogTitle>Delete “{item.label}”?</AlertDialogTitle>
        <AlertDialogDescription>
          It disappears from the website menu. To bring it back later, hide it
          instead of deleting it.
        </AlertDialogDescription>
        <div aria-live="polite">
          {error && <Alert variant="error">{error}</Alert>}
        </div>
        <DialogFooter>
          <AlertDialogClose render={<Button variant="secondary" />}>
            Keep it
          </AlertDialogClose>
          <Button variant="destructive" loading={pending} onClick={onConfirm}>
            {pending ? 'Deleting…' : 'Delete link'}
          </Button>
        </DialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
