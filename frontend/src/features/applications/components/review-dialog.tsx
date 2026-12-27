'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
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
import { TextareaField } from '@/components/ui/form';
import { useNotify } from '@/components/ui/toast';
import { reviewErrorMessage } from '../error-messages';
import { useReviewApplication } from '../hooks/use-applications';
import { rejectSchema } from '../schemas';
import type { ApplicationDetail, ReviewStep } from '../types';

interface ReviewDialogProps {
  application: ApplicationDetail;
}

/** Approving creates an account and sends emails, so it is asked for once more. */
export function ApproveDialog({ application }: ReviewDialogProps) {
  const { open, setOpen, error, pending, submit } = useDecision(
    application,
    'Application approved',
  );
  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger render={<Button />}>Approve</AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogTitle>Approve {application.name}?</AlertDialogTitle>
        <AlertDialogDescription>
          They become an active member, and {application.email} receives an
          invitation to set a password. This cannot be taken back here.
        </AlertDialogDescription>
        <Problem error={error} />
        <DialogFooter>
          <AlertDialogClose render={<Button variant="secondary" />}>
            Cancel
          </AlertDialogClose>
          <Button loading={pending} onClick={() => submit({ step: 'approve' })}>
            {pending ? 'Approving…' : 'Approve and invite'}
          </Button>
        </DialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

/** Rejecting needs a note for the chapter's records (APP-05). */
export function RejectDialog({ application }: ReviewDialogProps) {
  const { open, setOpen, error, pending, submit } = useDecision(
    application,
    'Application rejected',
  );
  const { register, handleSubmit, formState } = useForm({
    resolver: zodResolver(rejectSchema),
    defaultValues: { note: '' },
  });
  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger render={<Button variant="destructive" />}>
        Reject
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogTitle>Reject {application.name}?</AlertDialogTitle>
        <AlertDialogDescription>
          They receive a short, friendly email without your note. The
          application stays in the records, and they may apply again.
        </AlertDialogDescription>
        <form
          noValidate
          onSubmit={handleSubmit(({ note }) =>
            submit({ step: 'reject', note }),
          )}
          className="flex flex-col gap-md"
        >
          <TextareaField
            label="Note for the chapter"
            rows={4}
            maxLength={1000}
            aria-required
            error={formState.errors.note?.message}
            {...register('note')}
          />
          <Problem error={error} />
          <DialogFooter>
            <AlertDialogClose render={<Button variant="secondary" />}>
              Cancel
            </AlertDialogClose>
            <Button type="submit" variant="destructive" loading={pending}>
              {pending ? 'Rejecting…' : 'Reject application'}
            </Button>
          </DialogFooter>
        </form>
      </AlertDialogContent>
    </AlertDialog>
  );
}

function Problem({ error }: { error: string | null }) {
  return (
    <div aria-live="polite" className="empty:hidden">
      {error && <Alert variant="error">{error}</Alert>}
    </div>
  );
}

function useDecision(application: ApplicationDetail, done: string) {
  const [open, setOpenState] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const review = useReviewApplication(application.id);
  const notify = useNotify();

  return {
    open,
    error,
    pending: review.isPending,
    setOpen: (next: boolean) => {
      setOpenState(next);
      if (!next) setError(null);
    },
    submit: async (step: ReviewStep) => {
      setError(null);
      try {
        await review.mutateAsync(step);
        notify(done, application.name);
        setOpenState(false);
      } catch (caught) {
        setError(reviewErrorMessage(caught));
      }
    },
  };
}
