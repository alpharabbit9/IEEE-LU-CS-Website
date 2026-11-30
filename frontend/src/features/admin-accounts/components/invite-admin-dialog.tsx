'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { UserPlus } from 'lucide-react';
import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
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
import { adminErrorMessage } from '../error-messages';
import { useInviteAdmin } from '../hooks/use-admin-accounts';
import {
  type InviteAdminValues,
  inviteAdminSchema,
  roleRequest,
} from '../schemas';
import { RoleSelect } from './role-select';
import { SectionCheckboxes } from './section-checkboxes';

const EMPTY: InviteAdminValues = {
  fullName: '',
  email: '',
  roleCode: 'DEPARTMENT_ADMIN',
  scopes: [],
};

/**
 * Invite someone who has no account (ADR 0008 §1). Committee members on the club roster should
 * sign up themselves and be given a role from the list instead, so no duplicate record appears.
 */
export function InviteAdminDialog() {
  const [open, setOpen] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const invite = useInviteAdmin();
  const notify = useNotify();
  const {
    register,
    handleSubmit,
    reset,
    control,
    formState: { errors, isSubmitting },
  } = useForm<InviteAdminValues>({
    resolver: zodResolver(inviteAdminSchema),
    defaultValues: EMPTY,
  });
  const isDepartmentAdmin =
    useWatch({ control, name: 'roleCode' }) === 'DEPARTMENT_ADMIN';

  const onOpenChange = (next: boolean) => {
    setOpen(next);
    if (!next) {
      reset(EMPTY);
      setFormError(null);
    }
  };

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      const account = await invite.mutateAsync(roleRequest(values));
      notify(
        'Invitation sent',
        `${account.fullName} will get an email to choose a password.`,
      );
      onOpenChange(false);
    } catch (error) {
      setFormError(adminErrorMessage(error));
    }
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger render={<Button />}>
        <UserPlus aria-hidden strokeWidth={1.5} className="size-5" />
        Invite admin
      </DialogTrigger>
      <DialogContent>
        <DialogTitle>Invite an admin</DialogTitle>
        <DialogDescription>
          For someone without an account. If the person is on the club roster,
          ask them to sign up first, then give them a role from the list.
        </DialogDescription>
        <form noValidate onSubmit={onSubmit} className="flex flex-col gap-md">
          {formError && <Alert variant="error">{formError}</Alert>}
          <FormField
            label="Full name"
            autoComplete="off"
            aria-required
            error={errors.fullName?.message}
            {...register('fullName')}
          />
          <FormField
            label="Email address"
            type="email"
            autoComplete="off"
            aria-required
            hint="The invitation is sent here."
            error={errors.email?.message}
            {...register('email')}
          />
          <RoleSelect
            id="invite-role"
            error={errors.roleCode?.message}
            registration={register('roleCode')}
          />
          {isDepartmentAdmin && (
            <SectionCheckboxes
              idPrefix="invite"
              registration={register('scopes')}
              error={errors.scopes?.message}
            />
          )}
          <DialogFooter>
            <DialogClose render={<Button variant="secondary" />}>
              Cancel
            </DialogClose>
            <Button type="submit" loading={isSubmitting}>
              {isSubmitting ? 'Sending…' : 'Send invitation'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
