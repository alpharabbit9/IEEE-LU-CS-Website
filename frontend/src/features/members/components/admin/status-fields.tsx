'use client';

import {
  type FieldErrors,
  type UseFormRegister,
  useWatch,
  type Control,
} from 'react-hook-form';
import { FormField } from '@/components/ui/form';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import { STATUS_LABELS } from '../../member-text';
import type { StatusValues } from '../../schemas';

const EFFECTS = {
  ACTIVE: 'Listed in the public directory.',
  INACTIVE: 'Hidden from the directory, and their public page is closed.',
  ALUMNI: 'Not in the directory, but their public page stays open.',
} as const;

/** Status and, for alumni, the date (ALU-01). */
export function StatusFields({
  control,
  register,
  errors,
}: {
  control: Control<StatusValues>;
  register: UseFormRegister<StatusValues>;
  errors: FieldErrors<StatusValues>;
}) {
  const status = useWatch({ control, name: 'status' });
  return (
    <>
      <div className="flex flex-col gap-xs">
        <Label htmlFor="status">Status</Label>
        <NativeSelect
          id="status"
          aria-describedby="status-hint"
          {...register('status')}
        >
          {(['ACTIVE', 'ALUMNI', 'INACTIVE'] as const).map((value) => (
            <option key={value} value={value}>
              {STATUS_LABELS[value]}
            </option>
          ))}
        </NativeSelect>
        <p
          id="status-hint"
          aria-live="polite"
          className="type-small text-muted"
        >
          {EFFECTS[status]}
        </p>
      </div>
      {status === 'ALUMNI' && (
        <FormField
          label="Alumni since"
          type="date"
          aria-required
          error={errors.alumniSince?.message}
          {...register('alumniSince')}
        />
      )}
    </>
  );
}
