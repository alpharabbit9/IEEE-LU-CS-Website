import type { UseFormSetError } from 'react-hook-form';
import { ApiError } from '@/lib/api/api-error';
import { achievementSchema, type AchievementValues } from './schema';

/** Puts what the API refused next to the field it is about. */
export function showFieldErrors(
  error: unknown,
  setError: UseFormSetError<AchievementValues>,
): void {
  const details = error instanceof ApiError ? error.details : undefined;
  for (const { field, messages } of details ?? []) {
    if (field in achievementSchema.shape) {
      setError(field as keyof AchievementValues, { message: messages[0] });
    }
  }
}
