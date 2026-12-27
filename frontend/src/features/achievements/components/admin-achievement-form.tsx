'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { type ReactNode, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { DialogClose, DialogFooter } from '@/components/ui/dialog';
import { submissionErrorMessage } from '@/features/submissions/error-messages';
import { showFieldErrors } from '../form-errors';
import {
  achievementSchema,
  type AchievementValues,
  toBody,
  toValues,
} from '../schema';
import type { AchievementRecord } from '../types';
import { AchievementFields } from './achievement-fields';

/** The fields with one save button, for a correction and for an official entry. */
export function AdminAchievementForm({
  achievement,
  memberId,
  confirm,
  children,
  onSave,
}: {
  achievement?: AchievementRecord;
  /** Whose achievement it is. */
  memberId: string;
  confirm: string;
  /** Above the fields. */
  children?: ReactNode;
  onSave: (body: object) => Promise<void>;
}) {
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<AchievementValues>({
    resolver: zodResolver(achievementSchema),
    defaultValues: toValues(achievement),
  });
  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      await onSave(toBody(values));
    } catch (error) {
      setFormError(submissionErrorMessage(error));
      showFieldErrors(error, setError);
    }
  });
  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.stopPropagation();
        return onSubmit(event);
      }}
      className="flex flex-col gap-md"
    >
      {children}
      <AchievementFields
        register={register}
        errors={errors}
        kept={achievement?.category}
        projects={`/admin/achievements/project-options?memberId=${memberId}`}
        keptProject={achievement?.project}
      />
      <div aria-live="polite" className="empty:hidden">
        {formError && <Alert variant="error">{formError}</Alert>}
      </div>
      <DialogFooter>
        <DialogClose render={<Button variant="secondary" />}>
          Cancel
        </DialogClose>
        <Button type="submit" loading={isSubmitting}>
          {isSubmitting ? 'Saving…' : confirm}
        </Button>
      </DialogFooter>
    </form>
  );
}
