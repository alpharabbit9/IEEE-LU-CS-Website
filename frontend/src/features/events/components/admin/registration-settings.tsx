'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { Users } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';
import { Alert } from '@/components/ui/alert';
import { Button, buttonClassName } from '@/components/ui/button';
import { CARD } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { FormField } from '@/components/ui/form';
import { Switch } from '@/components/ui/switch';
import { useNotify } from '@/components/ui/toast';
import { ApiError } from '@/lib/api/api-error';
import { fromChapterInput, toChapterInput } from '@/lib/dates';
import { cn } from '@/lib/utils';
import { eventErrorMessage } from '../../error-messages';
import { useChangeEvents } from '../../hooks/use-events';
import { FIELD_LABELS } from '../../registration-form';
import type {
  AdminEvent,
  AdminRegistration,
  EventRights,
  RegistrationFieldKey,
} from '../../types';
import { RegistrationStatusBadge } from '../registration-status-badge';

const schema = z
  .object({
    isEnabled: z.boolean(),
    openAt: z.string(),
    closeAt: z.string(),
    capacity: z
      .string()
      .trim()
      .refine(
        (value) =>
          value === '' || (/^\d{1,6}$/.test(value) && Number(value) > 0),
        'Enter a whole number of 1 or more, or leave it empty.',
      ),
    fields: z.array(
      z.object({
        key: z.custom<RegistrationFieldKey>(),
        isEnabled: z.boolean(),
        isRequired: z.boolean(),
      }),
    ),
  })
  .refine(({ openAt, closeAt }) => !openAt || !closeAt || openAt < closeAt, {
    path: ['openAt'],
    message: 'It must open before it closes.',
  });
type Values = z.infer<typeof schema>;

const toValues = (saved: AdminRegistration): Values => ({
  isEnabled: saved.isEnabled,
  openAt: saved.openAt ? toChapterInput(saved.openAt) : '',
  closeAt: saved.closeAt ? toChapterInput(saved.closeAt) : '',
  capacity: saved.capacity?.toString() ?? '',
  fields: saved.fields,
});

/** EVT-11, EVT-13, EVT-14: when people can register, how many, and what they are asked. */
export function RegistrationSettings({
  event,
  rights,
}: {
  event: AdminEvent;
  rights: EventRights;
}) {
  const { registration } = event;
  const [formError, setFormError] = useState<string | null>(null);
  const change = useChangeEvents();
  const notify = useNotify();
  const {
    register,
    control,
    handleSubmit,
    setError,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: toValues(registration),
  });
  const isEnabled = useWatch({ control, name: 'isEnabled' });

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      const saved = await change.mutateAsync({
        path: `/${event.id}/registration`,
        method: 'PUT',
        body: {
          isEnabled: values.isEnabled,
          openAt: values.openAt ? fromChapterInput(values.openAt) : null,
          closeAt: values.closeAt ? fromChapterInput(values.closeAt) : null,
          capacity: values.capacity ? Number(values.capacity) : null,
          fields: values.fields,
        },
      });
      if (saved) reset(toValues(saved.registration));
      notify('Registration settings saved', event.title);
    } catch (error) {
      setFormError(eventErrorMessage(error));
      const details = error instanceof ApiError ? error.details : undefined;
      for (const { field, messages } of details ?? []) {
        if (field === 'openAt' || field === 'closeAt' || field === 'capacity') {
          setError(field, { message: messages[0] });
        }
      }
    }
  });

  return (
    <form
      noValidate
      onSubmit={onSubmit}
      className={cn(CARD, 'flex flex-col gap-lg p-lg')}
    >
      <div className="flex flex-wrap items-start justify-between gap-md">
        <div className="flex flex-col items-start gap-sm">
          <h2 className="type-h3 text-primary">Registration</h2>
          <div className="flex flex-wrap items-center gap-sm type-body text-secondary">
            {registration.status && (
              <RegistrationStatusBadge status={registration.status} />
            )}
            <span className="tabular-nums">
              {registration.registeredCount} registered
            </span>
          </div>
        </div>
        {rights.canReadRegistrations && (
          <Link
            href={`/dashboard/events/${event.id}/registrations`}
            className={buttonClassName('secondary')}
          >
            <Users aria-hidden strokeWidth={1.5} className="size-5" />
            See who registered
          </Link>
        )}
      </div>

      <label className="flex items-center gap-sm self-start type-body font-medium text-primary">
        <Controller
          control={control}
          name="isEnabled"
          render={({ field }) => (
            <Switch checked={field.value} onCheckedChange={field.onChange} />
          )}
        />
        People can register on the website
      </label>

      {/* Hidden, not unmounted: switching off and on again keeps what was set. */}
      <div hidden={!isEnabled} className="flex flex-col gap-lg">
        <div className="grid gap-md sm:grid-cols-2">
          <FormField
            label="Opens"
            type="datetime-local"
            hint="Bangladesh time. Empty: at once."
            error={errors.openAt?.message}
            {...register('openAt')}
          />
          <FormField
            label="Closes"
            type="datetime-local"
            hint="Bangladesh time. Empty: when the event starts."
            error={errors.closeAt?.message}
            {...register('closeAt')}
          />
          <FormField
            label="Number of places"
            inputMode="numeric"
            autoComplete="off"
            hint="Empty: no limit. Registration stops by itself when they are gone."
            error={errors.capacity?.message}
            {...register('capacity')}
          />
        </div>
        <Controller
          control={control}
          name="fields"
          render={({ field }) => (
            <FieldChoices value={field.value} onChange={field.onChange} />
          )}
        />
      </div>

      <div aria-live="polite" className="empty:hidden">
        {formError && <Alert variant="error">{formError}</Alert>}
      </div>
      <Button type="submit" loading={isSubmitting} className="self-start">
        {isSubmitting ? 'Saving…' : 'Save registration settings'}
      </Button>
    </form>
  );
}

function FieldChoices({
  value,
  onChange,
}: {
  value: Values['fields'];
  onChange: (fields: Values['fields']) => void;
}) {
  const set = (
    key: RegistrationFieldKey,
    next: Partial<Values['fields'][number]>,
  ) =>
    onChange(
      value.map((field) => (field.key === key ? { ...field, ...next } : field)),
    );
  return (
    <fieldset>
      <legend className="mb-xs type-body font-medium text-primary">
        What the form asks
      </legend>
      <p className="mb-sm type-small text-muted">
        Name and email are always asked.
      </p>
      <ul className="flex flex-col divide-y divide-border rounded-sm border border-border px-md">
        {value
          .filter(({ key }) => key !== 'name' && key !== 'email')
          .map(({ key, isEnabled, isRequired }) => (
            <li
              key={key}
              className="flex flex-wrap items-center justify-between gap-x-lg py-sm"
            >
              <Checkbox
                label={FIELD_LABELS[key]}
                checked={isEnabled}
                onChange={({ target }) =>
                  set(key, {
                    isEnabled: target.checked,
                    isRequired: target.checked && isRequired,
                  })
                }
              />
              <Checkbox
                label="Must be answered"
                aria-label={`${FIELD_LABELS[key]} must be answered`}
                checked={isRequired}
                disabled={!isEnabled}
                onChange={({ target }) =>
                  set(key, { isRequired: target.checked })
                }
              />
            </li>
          ))}
      </ul>
    </fieldset>
  );
}
