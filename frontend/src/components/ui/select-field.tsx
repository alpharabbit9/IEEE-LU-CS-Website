import type { ComponentProps } from 'react';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';

/** `FormField` for a choice. */
export function SelectField({
  name,
  label,
  error,
  ...props
}: ComponentProps<typeof NativeSelect> & {
  name: string;
  label: string;
  error?: string;
}) {
  return (
    <div className="flex flex-col gap-xs">
      <Label htmlFor={name}>{label}</Label>
      <NativeSelect
        id={name}
        name={name}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${name}-error` : undefined}
        {...props}
      />
      {error && (
        <p id={`${name}-error`} className="type-small text-danger-500">
          {error}
        </p>
      )}
    </div>
  );
}
