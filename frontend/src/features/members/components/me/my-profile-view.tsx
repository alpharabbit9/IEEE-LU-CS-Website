'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { type ReactNode, useState } from 'react';
import {
  type Control,
  Controller,
  type FieldErrors,
  useForm,
  type UseFormRegister,
} from 'react-hook-form';
import { type ImageChoice, ImageField } from '@/components/shared/image-field';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { CARD } from '@/components/ui/card';
import { FormField, TextareaField } from '@/components/ui/form';
import { Switch } from '@/components/ui/switch';
import { TextLink } from '@/components/ui/text-link';
import { ToastProvider, useNotify } from '@/components/ui/toast';
import { formatDay } from '@/lib/dates';
import { cn } from '@/lib/utils';
import { memberErrorMessage } from '../../error-messages';
import { useChangeMyProfile } from '../../hooks/use-my-profile';
import { STATUS_LABELS } from '../../member-text';
import { profileSchema, type ProfileValues } from '../../schemas';
import type { MemberLink, MyProfile, PrivacySettings } from '../../types';
import { LinksField } from '../links-field';

const PRIVACY_LABELS: Record<keyof PrivacySettings, string> = {
  email: 'Email',
  phone: 'Phone',
  batch: 'Batch',
  bio: 'Bio',
  links: 'Links',
};

const toValues = (profile: MyProfile): ProfileValues => ({
  preferredName: profile.preferredName ?? '',
  bio: profile.bio ?? '',
  links: profile.links,
  privacy: profile.privacy,
});

/** `/me` (MEM-19, MEM-20, PRIV-04). */
export function MyProfileView({ profile }: { profile: MyProfile }) {
  return (
    <ToastProvider>
      <div className="grid items-start gap-lg lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <ProfileForm initial={profile} />
        <ChapterRecord profile={profile} />
      </div>
    </ToastProvider>
  );
}

function ProfileForm({ initial }: { initial: MyProfile }) {
  const [saved, setSaved] = useState(initial);
  const [photo, setPhoto] = useState<ImageChoice>({ kind: 'keep' });
  // A new field after each save, so the file input forgets the file it just sent.
  const [version, setVersion] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const change = useChangeMyProfile();
  const notify = useNotify();
  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: toValues(initial),
  });

  const onSubmit = handleSubmit(async (values) => {
    setError(null);
    let detailsSaved = false;
    try {
      let next = await change.mutateAsync({
        kind: 'details',
        body: {
          ...values,
          preferredName: values.preferredName || null,
          bio: values.bio || null,
        },
      });
      detailsSaved = true;
      if (photo.kind === 'replace') {
        next = await change.mutateAsync({ kind: 'photo', file: photo.file });
      } else if (photo.kind === 'remove') {
        next = await change.mutateAsync({ kind: 'remove-photo' });
      }
      setSaved(next);
      reset(toValues(next));
      setPhoto({ kind: 'keep' });
      setVersion((current) => current + 1);
      notify('Profile saved');
    } catch (caught) {
      setError(
        `${detailsSaved ? 'Your details are saved, but the photo is not. ' : ''}${memberErrorMessage(caught)}`,
      );
    }
  });

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-lg">
      <Card title="What you can change">
        <ImageField
          key={version}
          id="my-photo"
          label="Photo"
          hint="It is shown as a square."
          shape="square"
          maxMegabytes={4}
          savedUrl={saved.photoUrl}
          choice={photo}
          onChange={setPhoto}
        />
        <FormField
          label="Preferred name"
          autoComplete="nickname"
          hint="What people call you, if it differs from your full name."
          maxLength={60}
          error={errors.preferredName?.message}
          {...register('preferredName')}
        />
        <TextareaField
          label="Bio"
          rows={5}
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
      </Card>
      <Card
        title="Who can see it"
        lead="Switched on means anyone can see it on your public profile. Your name, photo and department are always public; your student ID and IEEE number never are."
      >
        <div className="flex flex-col">
          {(Object.keys(PRIVACY_LABELS) as (keyof PrivacySettings)[]).map(
            (field) => (
              // Base UI labels a switch through a wrapping <label>.
              <label
                key={field}
                className="flex cursor-pointer items-center justify-between gap-md border-t border-border py-md type-body font-medium text-primary first:border-0"
              >
                Show {PRIVACY_LABELS[field].toLowerCase()}
                <Controller
                  control={control}
                  name={`privacy.${field}`}
                  render={({ field: { value, onChange } }) => (
                    <Switch checked={value} onCheckedChange={onChange} />
                  )}
                />
              </label>
            ),
          )}
        </div>
      </Card>
      <div className="flex flex-col items-start gap-md">
        <div aria-live="polite" className="empty:hidden">
          {error && <Alert variant="error">{error}</Alert>}
        </div>
        <Button type="submit" loading={isSubmitting}>
          {isSubmitting ? 'Saving…' : 'Save profile'}
        </Button>
      </div>
    </form>
  );
}

/** What only the chapter changes, shown so the member can spot a mistake (MEM-20). */
function ChapterRecord({ profile }: { profile: MyProfile }) {
  const facts: [string, string | null][] = [
    ['Full name', profile.fullName],
    ['Status', STATUS_LABELS[profile.membershipStatus]],
    ['Email', profile.email],
    ['Phone', profile.phone],
    ['Student ID', profile.studentId],
    ['Department', profile.department],
    ['Batch', profile.batch],
    ['Joined on', profile.joiningDate && formatDay(profile.joiningDate)],
    ['IEEE number', profile.ieeeId],
    ['IEEE membership', profile.ieeeMembershipStatus],
    ['IEEE CS membership', profile.ieeeCsMembershipStatus],
  ];
  return (
    <Card title="Kept by the chapter">
      <dl className="flex flex-col gap-md">
        {facts.map(([label, value]) => (
          <div key={label}>
            <dt className="type-small text-muted">{label}</dt>
            <dd className="type-body break-words text-primary">
              {value ?? 'Not on record'}
            </dd>
          </div>
        ))}
      </dl>
      <p className="border-t border-border pt-md type-small text-secondary">
        Something wrong or missing?{' '}
        <TextLink href="/contact">Write to the chapter</TextLink>.
      </p>
    </Card>
  );
}

function Card({
  title,
  lead,
  children,
}: {
  title: string;
  lead?: string;
  children: ReactNode;
}) {
  return (
    <section className={cn(CARD, 'flex flex-col gap-md p-lg')}>
      <h2 className="type-h3 text-primary">{title}</h2>
      {lead && <p className="type-small text-secondary">{lead}</p>}
      {children}
    </section>
  );
}
