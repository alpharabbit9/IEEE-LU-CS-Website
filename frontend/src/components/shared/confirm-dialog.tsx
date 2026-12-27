'use client';

import { type ReactElement, type ReactNode, useState } from 'react';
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

/** Asks before something is taken away, and stays open with the reason when it fails (ADM-05). */
export function ConfirmDialog({
  trigger,
  title,
  text,
  confirm,
  destructive = false,
  onConfirm,
  errorMessage,
}: {
  trigger: ReactElement;
  title: string;
  text: ReactNode;
  /** Label of the button that does it. */
  confirm: string;
  destructive?: boolean;
  onConfirm: () => Promise<void>;
  errorMessage: (error: unknown) => string;
}) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = async () => {
    setError(null);
    setBusy(true);
    try {
      await onConfirm();
      setOpen(false);
    } catch (caught) {
      setError(errorMessage(caught));
    } finally {
      setBusy(false);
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
        <AlertDialogTitle>{title}</AlertDialogTitle>
        <AlertDialogDescription>{text}</AlertDialogDescription>
        <div aria-live="polite" className="empty:hidden">
          {error && <Alert variant="error">{error}</Alert>}
        </div>
        <DialogFooter>
          <AlertDialogClose render={<Button variant="secondary" />}>
            Cancel
          </AlertDialogClose>
          <Button
            variant={destructive ? 'destructive' : 'primary'}
            loading={busy}
            onClick={run}
          >
            {busy ? 'One moment…' : confirm}
          </Button>
        </DialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
