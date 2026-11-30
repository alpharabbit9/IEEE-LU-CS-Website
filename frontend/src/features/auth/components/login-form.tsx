'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { FormField } from '@/components/ui/form';
import { TextLink } from '@/components/ui/text-link';
import { signIn } from '../actions/sign-in';
import { type LoginValues, loginSchema } from '../schemas';
import { applyFieldErrors } from './apply-form-result';

export function LoginForm({ next }: { next: string }) {
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    // On success the action redirects, so a result only ever describes a failure.
    const result = await signIn(values, next);
    if (result && !result.ok) {
      setFormError(result.message);
      applyFieldErrors(result, setError);
    }
  });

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
      <FormField
        label="Password"
        type="password"
        autoComplete="current-password"
        aria-required
        error={errors.password?.message}
        {...register('password')}
      />
      <TextLink href="/forgot-password" className="self-end type-small">
        Forgot your password?
      </TextLink>
      <Button type="submit" loading={isSubmitting}>
        {isSubmitting ? 'Signing in…' : 'Sign in'}
      </Button>
    </form>
  );
}
