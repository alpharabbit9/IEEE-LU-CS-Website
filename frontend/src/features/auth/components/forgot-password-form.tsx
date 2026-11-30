'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import Link from 'next/link';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Alert } from '@/components/ui/alert';
import { Button, buttonClassName } from '@/components/ui/button';
import { FormField } from '@/components/ui/form';
import { requestPasswordReset } from '../actions/password';
import { type ForgotPasswordValues, forgotPasswordSchema } from '../schemas';
import { applyFieldErrors } from './apply-form-result';

export function ForgotPasswordForm() {
  const [formError, setFormError] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: '' },
  });

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    const result = await requestPasswordReset(values);
    if (result.ok) {
      setSentTo(values.email);
      return;
    }
    setFormError(result.message);
    applyFieldErrors(result, setError);
  });

  if (sentTo) {
    return (
      <div className="flex flex-col gap-md">
        <Alert variant="success">
          If an account exists for {sentTo}, we have sent it a link to reset the
          password. Check your inbox, and your spam folder.
        </Alert>
        <Link href="/login" className={buttonClassName('secondary')}>
          Back to sign in
        </Link>
      </div>
    );
  }

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-md">
      {formError && <Alert variant="error">{formError}</Alert>}
      <FormField
        label="Email"
        type="email"
        autoComplete="email"
        aria-required
        error={errors.email?.message}
        {...register('email')}
      />
      <Button type="submit" loading={isSubmitting}>
        {isSubmitting ? 'Sending…' : 'Send reset link'}
      </Button>
    </form>
  );
}
