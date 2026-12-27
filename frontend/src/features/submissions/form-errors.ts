import type { FieldValues, Path, UseFormReturn } from 'react-hook-form';
import { ApiError } from '@/lib/api/api-error';

/** Puts what the API refused next to the field it is about; `links.0.url` belongs to `links`. */
export function showApiErrors<Values extends FieldValues>(
  error: unknown,
  form: UseFormReturn<Values>,
): void {
  const details = error instanceof ApiError ? error.details : undefined;
  const known = Object.keys(form.getValues());
  for (const { field, messages } of details ?? []) {
    const name = field.split('.')[0];
    if (known.includes(name)) {
      form.setError(name as Path<Values>, { message: messages[0] });
    }
  }
}
