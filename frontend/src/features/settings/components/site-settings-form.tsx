'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { CARD } from '@/components/ui/card';
import { FormField } from '@/components/ui/form';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useNotify } from '@/components/ui/toast';
import { ApiError } from '@/lib/api/api-error';
import { cn } from '@/lib/utils';
import { settingsErrorMessage } from '../error-messages';
import { useUpdateSettings } from '../hooks/use-site-settings';
import { type SettingsValues, settingsSchema } from '../schemas';
import { fieldName, groupedFields } from '../setting-fields';
import type { AdminSetting } from '../types';

const INPUT_TYPE = {
  text: 'text',
  email: 'email',
  'https-url': 'url',
} as const;

function toValues(items: AdminSetting[]): SettingsValues {
  return Object.fromEntries(
    items.map((item) => [fieldName(item.key), item.value ?? '']),
  );
}

/**
 * Chapter details, contact, social links and the copyright line (ADM-07). Only the fields that
 * changed are sent; an emptied optional field is cleared.
 */
export function SiteSettingsForm({ items }: { items: AdminSetting[] }) {
  const groups = useMemo(() => groupedFields(items), [items]);
  const schema = useMemo(() => settingsSchema(items), [items]);
  const update = useUpdateSettings();
  const notify = useNotify();
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<SettingsValues>({
    resolver: zodResolver(schema),
    defaultValues: toValues(items),
  });

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    const changed: Record<string, string | null> = {};
    for (const item of items) {
      const next = values[fieldName(item.key)] ?? '';
      if (next !== (item.value ?? ''))
        changed[item.key] = next === '' ? null : next;
    }
    if (Object.keys(changed).length === 0) {
      notify('Nothing to save', 'No setting was changed.');
      return;
    }
    try {
      const saved = await update.mutateAsync(changed);
      reset(toValues(saved.items));
      notify('Settings saved', 'The public pages now show the new details.');
    } catch (error) {
      setFormError(settingsErrorMessage(error));
      if (error instanceof ApiError) {
        for (const detail of error.details ?? []) {
          const key = detail.field.replace(/^values\./, '');
          setError(fieldName(key), { message: detail.messages[0] });
        }
      }
    }
  });

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-xl">
      <div aria-live="polite">
        {formError && <Alert variant="error">{formError}</Alert>}
      </div>
      {groups.map(({ group, fields }) => (
        <fieldset key={group} className={cn(CARD, 'flex flex-col gap-md p-lg')}>
          <legend className="px-xs type-h4 text-primary">{group}</legend>
          {fields.map((field) => {
            const error = errors[field.name]?.message;
            const hint = field.isRequired
              ? undefined
              : 'Optional. Leave empty to hide it.';
            if (field.multiline) {
              const hintId = `${field.name}-hint`;
              const errorId = `${field.name}-error`;
              return (
                <div key={field.key} className="flex flex-col gap-xs">
                  <Label htmlFor={field.name}>{field.label}</Label>
                  <Textarea
                    id={field.name}
                    maxLength={field.maxLength}
                    aria-invalid={error ? true : undefined}
                    aria-describedby={error ? `${hintId} ${errorId}` : hintId}
                    {...register(field.name)}
                  />
                  <p id={hintId} className="type-small text-muted">
                    {hint}
                  </p>
                  {error && (
                    <p id={errorId} className="type-small text-danger-500">
                      {error}
                    </p>
                  )}
                </div>
              );
            }
            return (
              <FormField
                key={field.key}
                label={field.label}
                type={INPUT_TYPE[field.kind]}
                maxLength={field.maxLength}
                aria-required={field.isRequired || undefined}
                hint={hint}
                error={error}
                {...register(field.name)}
              />
            );
          })}
        </fieldset>
      ))}
      <div className="flex justify-end">
        <Button
          type="submit"
          loading={isSubmitting}
          disabled={!isDirty && !isSubmitting}
        >
          {isSubmitting ? 'Saving…' : 'Save changes'}
        </Button>
      </div>
    </form>
  );
}
