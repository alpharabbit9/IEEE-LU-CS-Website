'use client';

import { Plus, X } from 'lucide-react';
import {
  type Control,
  type FieldErrors,
  useFieldArray,
  type UseFormRegister,
} from 'react-hook-form';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/native-select';
import { LINK_LABELS } from '../member-text';
import { MAX_LINKS } from '../schemas';
import type { MemberLink } from '../types';

interface WithLinks {
  links: MemberLink[];
}

/** Profile links, in the order they are shown. The same editor serves admins and members. */
export function LinksField({
  control,
  register,
  errors,
}: {
  control: Control<WithLinks>;
  register: UseFormRegister<WithLinks>;
  errors: FieldErrors<WithLinks>;
}) {
  const { fields, append, remove } = useFieldArray({ control, name: 'links' });
  return (
    <fieldset className="flex flex-col gap-sm">
      <legend className="mb-xs type-small font-medium text-primary">
        Links
      </legend>
      {fields.map((field, index) => {
        const error = errors.links?.[index]?.url?.message;
        const number = index + 1;
        return (
          <div key={field.id} className="flex flex-col gap-xs">
            <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-sm sm:grid-cols-[10rem_minmax(0,1fr)_auto]">
              <NativeSelect
                aria-label={`Kind of link ${number}`}
                className="max-sm:col-span-2"
                {...register(`links.${index}.type`)}
              >
                {Object.entries(LINK_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </NativeSelect>
              <Input
                type="url"
                aria-label={`Address of link ${number}`}
                placeholder="https://"
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? `link-${index}-error` : undefined}
                {...register(`links.${index}.url`)}
              />
              <Button
                variant="ghost"
                size="icon"
                aria-label={`Remove link ${number}`}
                onClick={() => remove(index)}
              >
                <X aria-hidden strokeWidth={1.5} className="size-5" />
              </Button>
            </div>
            {error && (
              <p
                id={`link-${index}-error`}
                className="type-small text-danger-500"
              >
                {error}
              </p>
            )}
          </div>
        );
      })}
      {fields.length < MAX_LINKS && (
        <Button
          variant="secondary"
          className="self-start"
          onClick={() => append({ type: 'GITHUB', url: '' })}
        >
          <Plus aria-hidden strokeWidth={1.5} className="size-5" />
          Add a link
        </Button>
      )}
    </fieldset>
  );
}
