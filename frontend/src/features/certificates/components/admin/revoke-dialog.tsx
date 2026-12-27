'use client';

import { type FormEvent, useState } from 'react';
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
import { TextareaField } from '@/components/ui/form';
import { useNotify } from '@/components/ui/toast';
import { certificateErrorMessage } from '../../error-messages';
import { useRevokeCertificate } from '../../hooks/use-certificates';
import type { CertificateDetail } from '../../types';

/** CER-07: for good, and with a reason. */
export function RevokeDialog({
  certificate: { id, recipient },
}: {
  certificate: CertificateDetail;
}) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string>();
  const revoke = useRevokeCertificate(id);
  const notify = useNotify();

  const send = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    event.stopPropagation();
    const reason = String(
      new FormData(event.currentTarget).get('reason') ?? '',
    ).trim();
    if (reason.length < 3) {
      setError('Write why it is revoked.');
      return;
    }
    setError(undefined);
    try {
      await revoke.mutateAsync(reason);
    } catch {
      // Shown below from the mutation itself.
      return;
    }
    setOpen(false);
    notify('Certificate revoked', recipient);
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        setError(undefined);
        revoke.reset();
      }}
    >
      <DialogTrigger render={<Button variant="destructive">Revoke</Button>} />
      <DialogContent>
        <DialogTitle>Revoke this certificate?</DialogTitle>
        <DialogDescription>
          Its page then says “revoked”, and it leaves the profile of {recipient}
          . This is final, but you can issue a new one.
        </DialogDescription>
        <form noValidate onSubmit={send} className="flex flex-col gap-md">
          <TextareaField
            name="reason"
            label="Why is it revoked?"
            rows={3}
            maxLength={1000}
            required
            hint="Only admins see this."
            error={error}
          />
          <div aria-live="polite" className="empty:hidden">
            {revoke.isError && (
              <Alert variant="error">
                {certificateErrorMessage(revoke.error)}
              </Alert>
            )}
          </div>
          <DialogFooter>
            <DialogClose render={<Button variant="secondary" />}>
              Cancel
            </DialogClose>
            <Button
              type="submit"
              variant="destructive"
              loading={revoke.isPending}
            >
              {revoke.isPending ? 'Saving…' : 'Revoke certificate'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
