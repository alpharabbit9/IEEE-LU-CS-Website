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
import { FormField, TextareaField } from '@/components/ui/form';
import { useNotify } from '@/components/ui/toast';
import { historyErrorMessage } from '../../error-messages';
import { useChangeHistory } from '../../hooks/use-history';
import {
  entrySchema,
  type EntryValues,
  toChosenLinks,
  toEntryInput,
  toEntryValues,
} from '../../schemas';
import type { AdminEntry } from '../../types';
import { LinkFields } from './link-fields';

/** Adds an entry, or changes one (HIS-04). */
export function EntryDialog({
  entry,
  trigger,
}: {
  entry?: AdminEntry;
  trigger: ReactElement;
}) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={trigger} />
      <DialogContent className="overscroll-contain sm:max-w-160">
        <DialogTitle>{entry ? 'Edit entry' : 'Add an entry'}</DialogTitle>
        <DialogDescription>
          Its date decides where it stands on the timeline. New committees
          appear there by themselves.
        </DialogDescription>
        <EntryForm entry={entry} onDone={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}

function EntryForm({
  entry,
  onDone,
}: {
  entry?: AdminEntry;
  onDone: () => void;
}) {
  const [links, setLinks] = useState(() => toChosenLinks(entry));
  const [image, setImage] = useState<ImageChoice>({ kind: 'keep' });
  // Set once the entry is stored, so that a second try after a failed picture does not add another.
  const [savedId, setSavedId] = useState(entry?.id ?? null);
  const [formError, setFormError] = useState<string | null>(null);
  const change = useChangeHistory();
  const notify = useNotify();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<EntryValues>({
    resolver: zodResolver(entrySchema),
    defaultValues: toEntryValues(entry),
  });

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    const body = toEntryInput(values, links);
    try {
      let id = savedId;
      if (id) {
        await change.mutateAsync({ kind: 'update', id, body });
      } else {
        id = (await change.mutateAsync({ kind: 'create', body }))!.id;
        setSavedId(id);
      }
      if (image.kind === 'replace') {
        await change.mutateAsync({ kind: 'image', id, file: image.file });
      } else if (image.kind === 'remove') {
        await change.mutateAsync({ kind: 'remove-image', id });
      }
      notify(entry ? 'Changes saved' : 'Entry added', values.title);
      onDone();
    } catch (error) {
      setFormError(historyErrorMessage(error));
    }
  });

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-md">
      <div aria-live="polite" className="empty:hidden">
        {formError && <Alert variant="error">{formError}</Alert>}
      </div>
      <div className="grid gap-md sm:grid-cols-[minmax(0,1fr)_11rem]">
        <FormField
          label="Title"
          autoComplete="off"
          aria-required
          maxLength={160}
          error={errors.title?.message}
          {...register('title')}
        />
        <FormField
          label="Date"
          type="date"
          aria-required
          error={errors.entryDate?.message}
          {...register('entryDate')}
        />
      </div>
      <TextareaField
        label="What happened (optional)"
        rows={4}
        maxLength={2000}
        error={errors.description?.message}
        {...register('description')}
      />
      <LinkFields links={links} onChange={setLinks} />
      <ImageField
        id="entry-image"
        label="Picture"
        shape="banner"
        maxMegabytes={5}
        savedUrl={entry?.imageUrl ?? null}
        choice={image}
        onChange={setImage}
      />
      <DialogFooter>
        <DialogClose render={<Button variant="secondary" />}>
          Cancel
        </DialogClose>
        <Button type="submit" loading={isSubmitting}>
          {isSubmitting ? 'Saving…' : entry ? 'Save changes' : 'Add entry'}
        </Button>
      </DialogFooter>
    </form>
  );
}
