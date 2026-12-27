'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { type ReactNode, useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { type ImageChoice, ImageField } from '@/components/shared/image-field';
import { RichTextField } from '@/components/shared/rich-text-field';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { CARD } from '@/components/ui/card';
import { FormField, TextareaField } from '@/components/ui/form';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import { Switch } from '@/components/ui/switch';
import { ApiError } from '@/lib/api/api-error';
import { cn } from '@/lib/utils';
import { eventErrorMessage } from '../../error-messages';
import {
  useChangeEvents,
  useEventCategories,
  useEventOptions,
} from '../../hooks/use-events';
import {
  eventSchema,
  type EventValues,
  toEventInput,
  toEventValues,
} from '../../schemas';
import type { AdminEvent } from '../../types';
import { PartnerChoices } from './partner-choices';

/** The details of an event (EVT-07). Speakers and the report have their own tabs. */
export function EventForm({
  event,
  onSaved,
}: {
  event?: AdminEvent;
  onSaved: (event: AdminEvent) => void;
}) {
  const [formError, setFormError] = useState<string | null>(null);
  const [banner, setBanner] = useState<ImageChoice>({ kind: 'keep' });
  // A new field after each save, so the file input forgets the file it just sent.
  const [bannerVersion, setBannerVersion] = useState(0);
  // Set once a new event is stored, so a retry after a failed banner never adds a second one.
  const [savedId, setSavedId] = useState(event?.id);
  const change = useChangeEvents();
  const { data: categories = [] } = useEventCategories();
  const { data: options } = useEventOptions();
  const {
    register,
    control,
    handleSubmit,
    setError,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<EventValues>({
    resolver: zodResolver(eventSchema),
    defaultValues: toEventValues(event),
  });
  const isOnline = useWatch({ control, name: 'isOnline' });
  // A retired category stays selectable on the event that already has it.
  const selectable = categories.filter(
    ({ id, isActive }) => isActive || id === event?.categoryId,
  );

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    let saved: AdminEvent | null;
    try {
      saved = await change.mutateAsync(
        savedId
          ? { path: `/${savedId}`, method: 'PATCH', body: toEventInput(values) }
          : { path: '', method: 'POST', body: toEventInput(values) },
      );
    } catch (error) {
      setFormError(eventErrorMessage(error));
      const details = error instanceof ApiError ? error.details : undefined;
      for (const { field, messages } of details ?? []) {
        if (field in eventSchema.shape) {
          setError(field as keyof EventValues, { message: messages[0] });
        }
      }
      return;
    }
    if (!saved) return;
    setSavedId(saved.id);
    try {
      if (banner.kind !== 'keep') {
        saved = await change.mutateAsync({
          path: `/${saved.id}/banner`,
          ...(banner.kind === 'replace'
            ? { method: 'POST', file: banner.file }
            : { method: 'DELETE' }),
        });
      }
    } catch (error) {
      setFormError(
        `The details are saved, but the banner is not. ${eventErrorMessage(error)}`,
      );
      return;
    }
    if (!saved) return;
    reset(toEventValues(saved));
    setBanner({ kind: 'keep' });
    setBannerVersion((version) => version + 1);
    onSaved(saved);
  });

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-xl">
      <Section title="The event">
        <div className="sm:col-span-2">
          <FormField
            label="Title"
            autoComplete="off"
            maxLength={160}
            hint={
              event
                ? 'The web address stays the same when you rename it.'
                : undefined
            }
            error={errors.title?.message}
            {...register('title')}
          />
        </div>
        <div className="flex flex-col gap-xs">
          <Label htmlFor="categoryId">Category</Label>
          <NativeSelect
            // Options arrive after the first render; the saved choice needs them to show.
            key={selectable.length}
            id="categoryId"
            aria-invalid={errors.categoryId ? true : undefined}
            aria-describedby={
              errors.categoryId ? 'categoryId-error' : undefined
            }
            {...register('categoryId')}
          >
            <option value="">Choose a category</option>
            {selectable.map(({ id, name }) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </NativeSelect>
          {errors.categoryId && (
            <p id="categoryId-error" className="type-small text-danger-500">
              {errors.categoryId.message}
            </p>
          )}
        </div>
        <span className="max-sm:hidden" />
        <FormField
          label="Starts"
          type="datetime-local"
          hint="Bangladesh time."
          error={errors.startAt?.message}
          {...register('startAt')}
        />
        <FormField
          label="Ends"
          type="datetime-local"
          hint="Bangladesh time."
          error={errors.endAt?.message}
          {...register('endAt')}
        />
        <div className="sm:col-span-2">
          <TextareaField
            label="Summary"
            rows={2}
            maxLength={300}
            hint="One or two sentences, shown on the event card."
            error={errors.summary?.message}
            {...register('summary')}
          />
        </div>
      </Section>

      <Section title="Place">
        <label className="flex items-center gap-sm type-body font-medium text-primary sm:col-span-2">
          <Controller
            control={control}
            name="isOnline"
            render={({ field }) => (
              <Switch checked={field.value} onCheckedChange={field.onChange} />
            )}
          />
          This event is online
        </label>
        <FormField
          label={isOnline ? 'Venue, if there is one too' : 'Venue'}
          autoComplete="off"
          hint="For example “Computer Lab 2”."
          error={errors.venue?.message}
          {...register('venue')}
        />
        {isOnline && (
          <FormField
            label="Link to join"
            type="url"
            placeholder="https://"
            autoComplete="off"
            hint="Everyone can see it once the event is published."
            error={errors.onlineUrl?.message}
            {...register('onlineUrl')}
          />
        )}
      </Section>

      <Section title="Presentation">
        <div className="flex flex-col gap-lg sm:col-span-2">
          <ImageField
            key={bannerVersion}
            id="event-banner"
            label="Banner"
            hint="A wide picture, at least 1600 pixels across, looks best."
            shape="banner"
            maxMegabytes={6}
            savedUrl={event?.bannerUrl ?? null}
            choice={banner}
            onChange={setBanner}
          />
          <Controller
            control={control}
            name="description"
            render={({ field, fieldState }) => (
              <RichTextField
                id="event-description"
                label="Description"
                hint="What happens, who it is for and what to bring."
                error={fieldState.error?.message}
                value={field.value}
                onChange={field.onChange}
              />
            )}
          />
          <Controller
            control={control}
            name="partnerIds"
            render={({ field }) => (
              <PartnerChoices
                partners={options?.partners ?? []}
                chosen={field.value}
                onChange={field.onChange}
              />
            )}
          />
        </div>
      </Section>

      <div className="flex flex-col items-start gap-md">
        <div aria-live="polite" className="empty:hidden">
          {formError && <Alert variant="error">{formError}</Alert>}
        </div>
        <Button type="submit" loading={isSubmitting}>
          {isSubmitting ? 'Saving…' : event ? 'Save changes' : 'Add as draft'}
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
