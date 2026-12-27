'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { type ImageChoice, ImageField } from '@/components/shared/image-field';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { DialogClose, DialogFooter } from '@/components/ui/dialog';
import { FormField } from '@/components/ui/form';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { useNotify } from '@/components/ui/toast';
import { ApiError } from '@/lib/api/api-error';
import { partnerErrorMessage } from '../error-messages';
import { useChangePartner } from '../hooks/use-partners';
import { GROUPS, TYPE_LABELS } from '../partner-text';
import {
  partnerSchema,
  type PartnerValues,
  toPartnerInput,
  toPartnerValues,
} from '../schemas';
import type { AdminPartner, PartnerGroup } from '../types';

interface PartnerFormProps {
  group: PartnerGroup;
  partner?: AdminPartner;
  onDone: () => void;
}

export function PartnerForm({ group, partner, onDone }: PartnerFormProps) {
  const { one, types } = GROUPS[group];
  const [formError, setFormError] = useState<string | null>(null);
  const [logo, setLogo] = useState<ImageChoice>({ kind: 'keep' });
  // Set once a new partner is stored, so a retry after a failed upload never adds a second one.
  const [savedId, setSavedId] = useState(partner?.id);
  const change = useChangePartner();
  const notify = useNotify();
  const {
    register,
    handleSubmit,
    control,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<PartnerValues>({
    resolver: zodResolver(partnerSchema),
    defaultValues: toPartnerValues(partner, types[0]),
  });

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    let id = savedId;
    try {
      const body = toPartnerInput(values);
      const saved = await change.mutateAsync(
        id ? { kind: 'update', id, body } : { kind: 'create', body },
      );
      id = saved?.id ?? id;
      setSavedId(id);
    } catch (error) {
      setFormError(partnerErrorMessage(error));
      const details = error instanceof ApiError ? error.details : undefined;
      for (const { field, messages } of details ?? []) {
        if (field in partnerSchema.shape) {
          setError(field as keyof PartnerValues, { message: messages[0] });
        }
      }
      return;
    }
    try {
      if (id && logo.kind === 'replace') {
        await change.mutateAsync({ kind: 'logo', id, file: logo.file });
      } else if (id && logo.kind === 'remove') {
        await change.mutateAsync({ kind: 'remove-logo', id });
      }
    } catch (error) {
      setFormError(
        `The details are saved, but the logo is not. ${partnerErrorMessage(error)}`,
      );
      return;
    }
    notify(partner ? 'Changes saved' : `New ${one} added`, values.name);
    onDone();
  });

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-md">
      <div aria-live="polite">
        {formError && <Alert variant="error">{formError}</Alert>}
      </div>
      <FormField
        label="Name"
        autoComplete="off"
        aria-required
        maxLength={120}
        error={errors.name?.message}
        {...register('name')}
      />
      <ImageField
        id="partner-logo"
        label="Logo"
        hint="A transparent background looks best."
        shape="logo"
        maxMegabytes={2}
        savedUrl={partner?.logoUrl ?? null}
        choice={logo}
        onChange={setLogo}
      />
      {types.length > 1 && (
        <div className="flex flex-col gap-xs">
          <Label htmlFor="partner-type">Type</Label>
          <NativeSelect id="partner-type" {...register('type')}>
            {types.map((type) => (
              <option key={type} value={type}>
                {TYPE_LABELS[type]}
              </option>
            ))}
          </NativeSelect>
        </div>
      )}
      <FormField
        label="Website"
        type="url"
        placeholder="https://"
        autoComplete="off"
        error={errors.website?.message}
        {...register('website')}
      />
      <div className="flex flex-col gap-xs">
        <Label htmlFor="partner-description">Description</Label>
        <Textarea
          id="partner-description"
          maxLength={600}
          aria-describedby="partner-description-hint"
          {...register('description')}
        />
        <p id="partner-description-hint" className="type-small text-muted">
          One or two sentences.
        </p>
      </div>
      <div className="grid gap-md sm:grid-cols-2">
        <FormField
          label="Partner since"
          type="date"
          error={errors.startDate?.message}
          {...register('startDate')}
        />
        <FormField
          label="Until"
          type="date"
          hint="Leave empty while it continues."
          error={errors.endDate?.message}
          {...register('endDate')}
        />
      </div>
      {/* Base UI labels a switch through a wrapping <label>. */}
      <label className="flex items-center gap-sm type-body font-medium text-primary">
        <Controller
          control={control}
          name="isFeatured"
          render={({ field }) => (
            <Switch checked={field.value} onCheckedChange={field.onChange} />
          )}
        />
        Featured
      </label>
      <DialogFooter>
        <DialogClose render={<Button variant="secondary" />}>
          Cancel
        </DialogClose>
        <Button type="submit" loading={isSubmitting}>
          {isSubmitting ? 'Saving…' : partner ? 'Save changes' : `Add ${one}`}
        </Button>
      </DialogFooter>
    </form>
  );
}
