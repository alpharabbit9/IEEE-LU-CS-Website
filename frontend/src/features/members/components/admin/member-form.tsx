'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { type ReactNode, useState } from 'react';
import {
  type Control,
  type FieldErrors,
  useForm,
  type UseFormRegister,
} from 'react-hook-form';
import { type ImageChoice, ImageField } from '@/components/shared/image-field';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { CARD } from '@/components/ui/card';
import { FormField, TextareaField } from '@/components/ui/form';
import { cn } from '@/lib/utils';
import { eachFieldError, memberErrorMessage } from '../../error-messages';
import { useChangeMember } from '../../hooks/use-members';
import {
  memberSchema,
  type MemberValues,
  toMemberInput,
  toMemberValues,
} from '../../schemas';
import type { AdminMember, MemberLink } from '../../types';
import { LinksField } from '../links-field';

interface MemberFormProps {
  /** Present when editing. */
  member?: AdminMember;
  /** Status fields, shown only for a new member; an existing one has its own dialog. */
  statusFields?: ReactNode;
  /** Extra values for a new member, or null to stop because one of them is wrong. */
  readStatus?: () => Promise<object | null>;
  onSaved: (member: AdminMember) => void;
}

/** Every detail an admin controls (MEM-20, ADM-01). */
export function MemberForm({
  member,
  statusFields,
  readStatus,
  onSaved,
}: MemberFormProps) {
  const [formError, setFormError] = useState<string | null>(null);
  const [photo, setPhoto] = useState<ImageChoice>({ kind: 'keep' });
  // A new field after each save, so the file input forgets the file it just sent.
  const [photoVersion, setPhotoVersion] = useState(0);
  // Set once a new member is stored, so a retry after a failed photo never adds a second one.
  const [savedId, setSavedId] = useState(member?.id);
  const change = useChangeMember();
  const {
    register,
    control,
    handleSubmit,
    setError,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<MemberValues>({
    resolver: zodResolver(memberSchema),
    defaultValues: toMemberValues(member),
  });
  const hasAccount = member?.hasAccount ?? false;
  const text = (
    name: Exclude<keyof MemberValues, 'links'>,
    label: string,
    more: { hint?: string; type?: string; readOnly?: boolean } = {},
  ) => (
    <FormField
      label={label}
      autoComplete="off"
      error={errors[name]?.message}
      {...more}
      {...register(name)}
    />
  );

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    const status = readStatus ? await readStatus() : {};
    if (!status) return;
    let saved: AdminMember | null;
    try {
      const body = toMemberInput(values, hasAccount);
      saved = await change.mutateAsync(
        savedId
          ? { kind: 'update', id: savedId, body }
          : { kind: 'create', body: { ...body, ...status } },
      );
    } catch (error) {
      setFormError(memberErrorMessage(error));
      eachFieldError(error, (field, message) => {
        if (field in memberSchema.shape)
          setError(field as keyof MemberValues, { message });
      });
      return;
    }
    if (!saved) return;
    setSavedId(saved.id);
    try {
      if (photo.kind === 'replace') {
        saved = await change.mutateAsync({
          kind: 'photo',
          id: saved.id,
          file: photo.file,
        });
      } else if (photo.kind === 'remove') {
        saved = await change.mutateAsync({
          kind: 'remove-photo',
          id: saved.id,
        });
      }
    } catch (error) {
      setFormError(
        `The details are saved, but the photo is not. ${memberErrorMessage(error)}`,
      );
      return;
    }
    if (!saved) return;
    // What the API stored, for example a trimmed name, becomes the new starting point.
    reset(toMemberValues(saved));
    setPhoto({ kind: 'keep' });
    setPhotoVersion((version) => version + 1);
    onSaved(saved);
  });

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-xl">
      <Section title="Person">
        {text('fullName', 'Full name')}
        {text('preferredName', 'Preferred name', {
          hint: 'What people call them, if different.',
        })}
        <div className="sm:col-span-2">
          <ImageField
            key={photoVersion}
            id="member-photo"
            label="Photo"
            shape="square"
            maxMegabytes={4}
            savedUrl={member?.photoUrl ?? null}
            choice={photo}
            onChange={setPhoto}
          />
        </div>
        {statusFields}
      </Section>
      <Section title="Contact">
        {text('email', 'Email', {
          type: 'email',
          readOnly: hasAccount,
          hint: hasAccount
            ? 'They sign in with this address, so it cannot be changed here.'
            : 'Private, unless the member shows it.',
        })}
        {text('phone', 'Phone', {
          type: 'tel',
          hint: 'Private, unless the member shows it.',
        })}
      </Section>
      <Section title="Studies">
        {text('studentId', 'Student ID', { hint: 'Never shown publicly.' })}
        {text('university', 'University')}
        {text('department', 'Department')}
        {text('batch', 'Batch')}
        {text('section', 'Section', { hint: 'Never shown publicly.' })}
      </Section>
      <Section title="Membership">
        {text('joiningDate', 'Joined the chapter on', { type: 'date' })}
        {text('ieeeId', 'IEEE number', { hint: 'Never shown publicly.' })}
        {text('ieeeMembershipStatus', 'IEEE membership', {
          hint: 'For example “Student Member”.',
        })}
        {text('ieeeCsMembershipStatus', 'IEEE Computer Society membership')}
      </Section>
      <Section title="Profile">
        <div className="flex flex-col gap-md sm:col-span-2">
          <TextareaField
            label="Bio"
            rows={4}
            maxLength={1000}
            error={errors.bio?.message}
            {...register('bio')}
          />
          <LinksField
            control={control as unknown as Control<{ links: MemberLink[] }>}
            register={
              register as unknown as UseFormRegister<{ links: MemberLink[] }>
            }
            errors={errors as FieldErrors<{ links: MemberLink[] }>}
          />
        </div>
      </Section>
      <div className="flex flex-col items-start gap-md">
        <div aria-live="polite" className="empty:hidden">
          {formError && <Alert variant="error">{formError}</Alert>}
        </div>
        <Button type="submit" loading={isSubmitting}>
          {isSubmitting ? 'Saving…' : member ? 'Save changes' : 'Add member'}
        </Button>
      </div>
    </form>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className={cn(CARD, 'flex flex-col gap-md p-lg')}>
      <h2 className="type-h3 text-primary">{title}</h2>
      <div className="grid gap-md sm:grid-cols-2">{children}</div>
    </section>
  );
}
