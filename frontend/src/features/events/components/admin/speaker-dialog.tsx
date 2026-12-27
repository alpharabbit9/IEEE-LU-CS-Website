'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { type ReactElement, useState } from 'react';
import { useForm } from 'react-hook-form';
import { type ImageChoice, ImageField } from '@/components/shared/image-field';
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
import { MemberPicker } from '@/features/members/components/member-picker';
import { eventErrorMessage } from '../../error-messages';
import { EVENT_MEMBERS, useChangeEvents } from '../../hooks/use-events';
import {
  speakerSchema,
  type SpeakerValues,
  toSpeakerValues,
} from '../../schemas';
import type { AdminEvent, AdminSpeaker } from '../../types';

interface SpeakerFormProps {
  event: AdminEvent;
  /** Present when editing. */
  speaker?: AdminSpeaker;
}

export function SpeakerDialog({
  trigger,
  ...props
}: SpeakerFormProps & { trigger: ReactElement }) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={trigger} />
      <DialogContent className="overscroll-contain sm:max-w-160">
        <DialogTitle>
          {props.speaker ? `Edit ${props.speaker.name}` : 'Add a speaker'}
        </DialogTitle>
        <DialogDescription>
          Pick a member, or fill in the details of a guest.
        </DialogDescription>
        {/* Mounted per opening, so every opening starts from the saved values. */}
        <SpeakerForm {...props} onDone={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}

function SpeakerForm({
  event,
  speaker,
  onDone,
}: SpeakerFormProps & { onDone: () => void }) {
  const [memberId, setMemberId] = useState(speaker?.memberId ?? null);
  const [photo, setPhoto] = useState<ImageChoice>({ kind: 'keep' });
  const [formError, setFormError] = useState<string | null>(null);
  // Set once a new speaker is stored, so a retry after a failed photo never adds a second one.
  const [savedId, setSavedId] = useState(speaker?.id);
  const change = useChangeEvents();
  const notify = useNotify();
  const {
    register,
    handleSubmit,
    setValue,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<SpeakerValues>({
    resolver: zodResolver(speakerSchema),
    defaultValues: toSpeakerValues(speaker),
  });
  const base = `/${event.id}/speakers`;

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    if (!values.name) {
      setError('name', { message: 'Enter the name, or pick a member.' });
      return;
    }
    const body = {
      memberId,
      name: values.name,
      designation: values.designation || null,
      profileUrl: values.profileUrl || null,
    };
    let id = savedId;
    try {
      const saved = await change.mutateAsync(
        id
          ? { path: `${base}/${id}`, method: 'PUT', body }
          : { path: base, method: 'POST', body },
      );
      // New speakers are added at the end.
      id ??= saved?.speakers.at(-1)?.id;
      setSavedId(id);
    } catch (error) {
      setFormError(eventErrorMessage(error));
      return;
    }
    try {
      if (id && photo.kind !== 'keep') {
        await change.mutateAsync({
          path: `${base}/${id}/photo`,
          ...(photo.kind === 'replace'
            ? { method: 'POST', file: photo.file }
            : { method: 'DELETE' }),
        });
      }
    } catch (error) {
      setFormError(
        `The speaker is saved, but the photo is not. ${eventErrorMessage(error)}`,
      );
      return;
    }
    notify(speaker ? 'Changes saved' : 'Speaker added', values.name);
    onDone();
  });

  return (
    <form
      noValidate
      onSubmit={(submit) => {
        // A dialog sits inside the page in React's tree: keep its submit to itself.
        submit.stopPropagation();
        return onSubmit(submit);
      }}
      className="flex flex-col gap-md"
    >
      <div aria-live="polite" className="empty:hidden">
        {formError && <Alert variant="error">{formError}</Alert>}
      </div>
      {memberId ? (
        <div className="flex flex-wrap items-center justify-between gap-sm rounded-sm bg-page px-md py-sm">
          <p className="type-body text-primary">
            Linked to a member. Their profile and photo are used.
          </p>
          <Button variant="ghost" onClick={() => setMemberId(null)}>
            Unlink
          </Button>
        </div>
      ) : (
        <MemberPicker
          source={EVENT_MEMBERS}
          label="Find a member"
          hint="Leave this empty for a guest."
          onPick={(member) => {
            setMemberId(member.id);
            setValue('name', member.fullName, { shouldValidate: true });
          }}
        />
      )}
      <FormField
        label="Name"
        autoComplete="off"
        error={errors.name?.message}
        {...register('name')}
      />
      <FormField
        label="Role"
        autoComplete="off"
        hint="For example “Senior Engineer, Example Ltd”."
        error={errors.designation?.message}
        {...register('designation')}
      />
      <FormField
        label="Link"
        type="url"
        placeholder="https://"
        autoComplete="off"
        hint="A page about the speaker. A member links to their profile here instead."
        error={errors.profileUrl?.message}
        {...register('profileUrl')}
      />
      <ImageField
        id="speaker-photo"
        label="Photo"
        shape="square"
        maxMegabytes={6}
        savedUrl={speaker?.photoUrl ?? null}
        choice={photo}
        onChange={setPhoto}
      />
      <DialogFooter>
        <DialogClose render={<Button variant="secondary" />}>
          Cancel
        </DialogClose>
        <Button type="submit" loading={isSubmitting}>
          {isSubmitting ? 'Saving…' : speaker ? 'Save changes' : 'Add speaker'}
        </Button>
      </DialogFooter>
    </form>
  );
}
