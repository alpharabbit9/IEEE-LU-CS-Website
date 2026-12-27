'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { CalendarDays, X } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { SearchPicker } from '@/components/shared/search-picker';
import { Alert } from '@/components/ui/alert';
import { Button, buttonClassName } from '@/components/ui/button';
import { FormField, TextareaField } from '@/components/ui/form';
import { useNotify } from '@/components/ui/toast';
import { galleryErrorMessage } from '../../error-messages';
import { GALLERY_API, useChangeGallery } from '../../hooks/use-gallery';
import {
  albumSchema,
  type AlbumValues,
  toAlbumInput,
  toAlbumValues,
} from '../../schemas';
import type { AdminAlbum, EventOption } from '../../types';

/** Title, year, text and event of an album (GAL-05, GAL-06). */
export function AlbumForm({
  album,
  onSaved,
}: {
  album?: AdminAlbum;
  onSaved: (album: AdminAlbum) => void;
}) {
  const [event, setEvent] = useState(album?.event ?? null);
  const [formError, setFormError] = useState<string | null>(null);
  const change = useChangeGallery();
  const notify = useNotify();
  const {
    register,
    handleSubmit,
    getValues,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<AlbumValues>({
    resolver: zodResolver(albumSchema),
    defaultValues: toAlbumValues(album),
  });

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    const body = toAlbumInput(values, event?.id ?? null);
    try {
      const saved = (await change.mutateAsync(
        album
          ? { kind: 'update', id: album.id, body }
          : { kind: 'create', body },
      )) as AdminAlbum;
      notify(album ? 'Changes saved' : 'Album added', saved.title);
      onSaved(saved);
    } catch (error) {
      setFormError(galleryErrorMessage(error));
    }
  });
  const pick = ({ id, title, year }: EventOption) => {
    setEvent({ id, title });
    setValue('year', String(year), { shouldValidate: true });
    if (!getValues('title').trim()) {
      setValue('title', title, { shouldValidate: true });
    }
  };

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-md">
      <div aria-live="polite" className="empty:hidden">
        {formError && <Alert variant="error">{formError}</Alert>}
      </div>
      {event ? (
        <div className="flex flex-col gap-xs">
          <p className="type-small font-medium text-primary">Event</p>
          <p className="flex items-center gap-sm rounded-sm border border-border bg-surface-card py-xs pr-xs pl-md type-body text-primary">
            <CalendarDays
              aria-hidden
              strokeWidth={1.5}
              className="size-5 shrink-0 text-muted"
            />
            <span className="min-w-0 flex-1 truncate">{event.title}</span>
            <button
              type="button"
              aria-label={`Remove the event ${event.title}`}
              onClick={() => setEvent(null)}
              className={buttonClassName('ghost', undefined, 'icon')}
            >
              <X aria-hidden strokeWidth={1.5} className="size-5" />
            </button>
          </p>
        </div>
      ) : (
        <SearchPicker<EventOption>
          source={`${GALLERY_API}/event-options`}
          label="Event (optional)"
          hint="The event page then links to this album."
          noun={['event', 'events']}
          onPick={pick}
        >
          {(option) => (
            <span className="flex min-w-0 flex-1 items-baseline justify-between gap-md">
              <span className="truncate type-body text-primary">
                {option.title}
              </span>
              <span className="type-small text-muted">{option.year}</span>
            </span>
          )}
        </SearchPicker>
      )}
      <div className="grid gap-md sm:grid-cols-[minmax(0,1fr)_8rem]">
        <FormField
          label="Title"
          autoComplete="off"
          aria-required
          maxLength={160}
          error={errors.title?.message}
          {...register('title')}
        />
        <FormField
          label="Year"
          inputMode="numeric"
          autoComplete="off"
          aria-required
          maxLength={4}
          error={errors.year?.message}
          {...register('year')}
        />
      </div>
      <TextareaField
        label="Description (optional)"
        rows={3}
        maxLength={2000}
        error={errors.description?.message}
        {...register('description')}
      />
      <Button type="submit" loading={isSubmitting} className="self-start">
        {isSubmitting ? 'Saving…' : album ? 'Save changes' : 'Add album'}
      </Button>
    </form>
  );
}
