import type { FieldValues, Path, UseFormSetError } from 'react-hook-form';
import type { FormResult } from '../types';

/** Puts a Server Action's field errors under their fields and focuses the first one. */
export function applyFieldErrors<T extends FieldValues>(
  result: FormResult,
  setError: UseFormSetError<T>,
): void {
  if (result.ok) return;
  const entries = Object.entries(result.fieldErrors ?? {}).filter(
    (entry): entry is [string, string] => typeof entry[1] === 'string',
  );
  entries.forEach(([field, message], index) => {
    setError(
      field as Path<T>,
      { type: 'server', message },
      { shouldFocus: index === 0 },
    );
  });
}
