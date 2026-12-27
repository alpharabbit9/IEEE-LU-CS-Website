'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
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
import { eachFieldError, memberErrorMessage } from '../../error-messages';
import { useChangeMember } from '../../hooks/use-members';
import { STATUS_LABELS } from '../../member-text';
import { statusSchema, type StatusValues } from '../../schemas';
import type { AdminMember } from '../../types';
import { StatusFields } from './status-fields';

export function StatusDialog({ member }: { member: AdminMember }) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button variant="secondary" />}>
        Change status
      </DialogTrigger>
      <DialogContent className="overscroll-contain">
        <DialogTitle>Change the status of {member.fullName}</DialogTitle>
        <DialogDescription>
          The change is kept in their status history.
        </DialogDescription>
        {/* Mounted per opening, so every opening starts from the saved status. */}
        <StatusForm member={member} onDone={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}

function StatusForm({
  member,
  onDone,
}: {
  member: AdminMember;
  onDone: () => void;
}) {
  const [error, setFormError] = useState<string | null>(null);
  const change = useChangeMember();
  const notify = useNotify();
  const { membershipStatus: current } = member;
  const {
    control,
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<StatusValues>({
    resolver: zodResolver(statusSchema),
    defaultValues: {
      status: current === 'APPLICANT' ? 'ACTIVE' : current,
      alumniSince: member.alumniSince ?? '',
      reason: '',
    },
  });

  const onSubmit = handleSubmit(async ({ status, alumniSince, reason }) => {
    setFormError(null);
    try {
      await change.mutateAsync({
        kind: 'status',
        id: member.id,
        body: {
          status,
          alumniSince: status === 'ALUMNI' ? alumniSince : null,
          reason: reason || null,
        },
      });
      notify(`Status: ${STATUS_LABELS[status]}`, member.fullName);
      onDone();
    } catch (caught) {
      setFormError(memberErrorMessage(caught));
      eachFieldError(caught, (field, message) => {
        if (field === 'alumniSince') setError(field, { message });
      });
    }
  });

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-md">
      <StatusFields control={control} register={register} errors={errors} />
      <TextareaField
        label="Reason (optional)"
        hint="Only admins see it."
        maxLength={300}
        error={errors.reason?.message}
        {...register('reason')}
      />
      <div aria-live="polite" className="empty:hidden">
        {error && <Alert variant="error">{error}</Alert>}
      </div>
      <DialogFooter>
        <DialogClose render={<Button variant="secondary" />}>
          Cancel
        </DialogClose>
        <Button type="submit" loading={isSubmitting}>
          {isSubmitting ? 'Saving…' : 'Save status'}
        </Button>
      </DialogFooter>
    </form>
  );
}
