'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { type ReactElement, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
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
import { FormField, TextareaField } from '@/components/ui/form';
import { useNotify } from '@/components/ui/toast';
import { MemberPicker } from '@/features/members/components/member-picker';
import { ApiError } from '@/lib/api/api-error';
import { chapterToday } from '@/lib/dates';
import { committeeErrorMessage } from '../../error-messages';
import {
  COMMITTEE_MEMBERS,
  useChangeCommittee,
} from '../../hooks/use-committee';
import type { AdminPosition, Organization, Session } from '../../types';
import { SelectField } from '@/components/ui/select-field';

const schema = z
  .object({
    titleId: z.string().min(1, 'Choose a position.'),
    teamId: z.string(),
    sessionId: z.string().min(1, 'Choose a session.'),
    startDate: z.string().min(1, 'Choose the first day.'),
    endDate: z.string(),
    description: z.string().trim(),
    responsibilities: z.string().trim(),
  })
  .refine(({ startDate, endDate }) => !endDate || startDate <= endDate, {
    path: ['endDate'],
    message: 'The last day cannot be before the first day.',
  });
type Values = z.infer<typeof schema>;

interface PositionFormProps {
  organization: Organization;
  /** Present when correcting. */
  position?: AdminPosition;
  /** The session a new position starts with. */
  session?: Session;
}

/** Assigns a position, or corrects one (MEM-15, MEM-17). */
export function PositionDialog({
  trigger,
  ...props
}: PositionFormProps & { trigger: ReactElement }) {
  const [open, setOpen] = useState(false);
  const { position } = props;
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={trigger} />
      <DialogContent className="overscroll-contain sm:max-w-160">
        <DialogTitle>
          {position ? 'Correct this position' : 'Assign a position'}
        </DialogTitle>
        <DialogDescription>
          {position
            ? 'For mistakes in the record. When somebody steps down, end the position instead.'
            : 'It appears on the team page and in the journey of the member.'}
        </DialogDescription>
        {/* Mounted per opening, so every opening starts from the saved values. */}
        <PositionForm {...props} onDone={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}

function PositionForm({
  organization,
  position,
  session,
  onDone,
}: PositionFormProps & { onDone: () => void }) {
  const today = chapterToday();
  const [member, setMember] = useState(position?.member ?? null);
  const [memberError, setMemberError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const change = useChangeCommittee();
  const notify = useNotify();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      titleId: position?.title.id ?? '',
      teamId: position?.team?.id ?? '',
      sessionId: position?.session.id ?? session?.id ?? '',
      startDate:
        position?.startDate ??
        (session && session.startDate < today ? session.startDate : today),
      endDate: position?.endDate ?? '',
      description: position?.description ?? '',
      responsibilities: position?.responsibilities ?? '',
    },
  });
  // A retired entry stays selectable on the position that already has it.
  const inUse = (items: Organization['teams'], keptId?: string) =>
    items.filter(({ id, isActive }) => isActive || id === keptId);

  const onSubmit = handleSubmit(
    async (values) => {
      setFormError(null);
      if (!member) {
        setMemberError('Choose a member.');
        return;
      }
      try {
        await change.mutateAsync({
          path: position ? `/positions/${position.id}` : '/positions',
          method: position ? 'PUT' : 'POST',
          body: {
            memberId: member.id,
            ...values,
            teamId: values.teamId || null,
            endDate: values.endDate || null,
          },
        });
      } catch (error) {
        setFormError(committeeErrorMessage(error));
        const details = error instanceof ApiError ? error.details : undefined;
        for (const { field, messages } of details ?? []) {
          if (field in schema.shape) {
            setError(field as keyof Values, { message: messages[0] });
          }
        }
        return;
      }
      notify(
        position ? 'Position corrected' : 'Position assigned',
        member.name,
      );
      onDone();
    },
    () => setMemberError(member ? null : 'Choose a member.'),
  );

  return (
    <form
      noValidate
      onSubmit={(event) => {
        // A dialog sits inside the page in React's tree: keep its submit to itself.
        event.stopPropagation();
        return onSubmit(event);
      }}
      className="flex flex-col gap-md"
    >
      {member ? (
        <div className="flex flex-wrap items-center justify-between gap-sm rounded-sm bg-page px-md py-sm">
          <p className="type-body font-medium text-primary">{member.name}</p>
          <Button variant="ghost" onClick={() => setMember(null)}>
            Choose someone else
          </Button>
        </div>
      ) : (
        <div className="flex flex-col gap-xs">
          <MemberPicker
            source={COMMITTEE_MEMBERS}
            label="Member"
            hint="Type a part of the name."
            onPick={({ id, fullName }) => {
              setMember({ id, name: fullName });
              setMemberError(null);
            }}
          />
          {memberError && (
            <p role="alert" className="type-small text-danger-500">
              {memberError}
            </p>
          )}
        </div>
      )}
      <div className="grid gap-md sm:grid-cols-2">
        <SelectField
          label="Position"
          error={errors.titleId?.message}
          {...register('titleId')}
        >
          <option value="">Choose…</option>
          {inUse(organization.titles, position?.title.id).map((title) => (
            <option key={title.id} value={title.id}>
              {title.name}
            </option>
          ))}
        </SelectField>
        <SelectField
          label="Team (optional)"
          error={errors.teamId?.message}
          {...register('teamId')}
        >
          <option value="">No team</option>
          {inUse(organization.teams, position?.team?.id).map((team) => (
            <option key={team.id} value={team.id}>
              {team.name}
            </option>
          ))}
        </SelectField>
      </div>
      <SelectField
        label="Session of the position"
        error={errors.sessionId?.message}
        {...register('sessionId')}
      >
        {organization.sessions.map(({ id, name }) => (
          <option key={id} value={id}>
            {name}
          </option>
        ))}
      </SelectField>
      <div className="grid gap-md sm:grid-cols-2">
        <FormField
          label="First day"
          type="date"
          max={today}
          error={errors.startDate?.message}
          {...register('startDate')}
        />
        <FormField
          label="Last day (optional)"
          type="date"
          max={today}
          hint="Leave empty while they hold it."
          error={errors.endDate?.message}
          {...register('endDate')}
        />
      </div>
      <TextareaField
        label="Short description (optional)"
        rows={2}
        maxLength={500}
        error={errors.description?.message}
        {...register('description')}
      />
      <TextareaField
        label="Responsibilities (optional)"
        rows={3}
        maxLength={2000}
        hint="Everyone can read this on the profile of the member."
        error={errors.responsibilities?.message}
        {...register('responsibilities')}
      />
      <div aria-live="polite" className="empty:hidden">
        {formError && <Alert variant="error">{formError}</Alert>}
      </div>
      <DialogFooter>
        <DialogClose render={<Button variant="secondary" />}>
          Cancel
        </DialogClose>
        <Button type="submit" loading={isSubmitting}>
          {isSubmitting
            ? 'Saving…'
            : position
              ? 'Save changes'
              : 'Assign position'}
        </Button>
      </DialogFooter>
    </form>
  );
}
