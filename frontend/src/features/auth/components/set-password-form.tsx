'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import Link from 'next/link';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Alert } from '@/components/ui/alert';
import { Button, buttonClassName } from '@/components/ui/button';
import { FormField } from '@/components/ui/form';
import { setPassword } from '../actions/password';
import { type SetPasswordValues, setPasswordSchema } from '../schemas';
import { applyFieldErrors } from './apply-form-result';

export function SetPasswordForm() {
  const [formError, setFormError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<SetPasswordValues>({
    resolver: zodResolver(setPasswordSchema),
    defaultValues: { password: '', confirmPassword: '' },
  });

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    const result = await setPassword(values);
    if (result.ok) {
      setDone(true);
      return;
    }
    setFormError(result.message);
    applyFieldErrors(result, setError);
  });

  if (done) {
    return (
      <div className="flex flex-col gap-md">
        <Alert variant="success">
          Your new password is set and you are signed in.
        </Alert>
        <Link href="/" className={buttonClassName('primary')}>
          Continue
        </Link>
      </div>
    );
  }

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-md">
      {formError && <Alert variant="error">{formError}</Alert>}
      <FormField
        label="New password"
        type="password"
        autoComplete="new-password"
        aria-required
        hint="At least 8 characters."
        error={errors.password?.message}
        {...register('password')}
      />
      <FormField
        label="Confirm new password"
        type="password"
        autoComplete="new-password"
        aria-required
        error={errors.confirmPassword?.message}
        {...register('confirmPassword')}
      />
      <Button type="submit" loading={isSubmitting}>
        {isSubmitting ? 'Saving…' : 'Set password'}
      </Button>
    </form>
  );
}
