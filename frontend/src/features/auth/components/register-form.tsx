'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { FormField } from '@/components/ui/form';
import { register as registerAccount } from '../actions/register';
import { type RegisterValues, registerSchema } from '../schemas';
import { applyFieldErrors } from './apply-form-result';

const EMPTY: RegisterValues = {
  fullName: '',
  ieeeId: '',
  email: '',
  password: '',
  confirmPassword: '',
  studentId: '',
  department: '',
  batch: '',
  section: '',
};

const LEGEND = 'type-h4 text-primary';

export function RegisterForm({ next }: { next: string }) {
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: EMPTY,
  });

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    const result = await registerAccount(values, next);
    if (result && !result.ok) {
      setFormError(result.message);
      applyFieldErrors(result, setError);
    }
  });

  const field = (name: keyof RegisterValues) => ({
    'aria-required': true,
    error: errors[name]?.message,
    ...register(name),
  });

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-lg">
      {formError && <Alert variant="error">{formError}</Alert>}

      <fieldset className="flex flex-col gap-md">
        <legend className={LEGEND}>Club membership</legend>
        <p className="type-small text-muted">
          These two are checked against the chapter roster.
        </p>
        <FormField
          label="Full name"
          autoComplete="name"
          hint="As registered with the club."
          {...field('fullName')}
        />
        <FormField
          label="IEEE ID"
          autoComplete="off"
          spellCheck={false}
          hint="The IEEE ID given to you by the club."
          {...field('ieeeId')}
        />
      </fieldset>

      <fieldset className="flex flex-col gap-md">
        <legend className={LEGEND}>Your details</legend>
        <FormField
          label="Email"
          type="email"
          autoComplete="email"
          {...field('email')}
        />
        <FormField
          label="Student ID"
          autoComplete="off"
          spellCheck={false}
          {...field('studentId')}
        />
        <FormField
          label="Department"
          autoComplete="off"
          {...field('department')}
        />
        <div className="grid gap-md sm:grid-cols-2">
          <FormField label="Batch" autoComplete="off" {...field('batch')} />
          <FormField label="Section" autoComplete="off" {...field('section')} />
        </div>
      </fieldset>

      <fieldset className="flex flex-col gap-md">
        <legend className={LEGEND}>Password</legend>
        <FormField
          label="Password"
          type="password"
          autoComplete="new-password"
          hint="At least 8 characters."
          {...field('password')}
        />
        <FormField
          label="Confirm password"
          type="password"
          autoComplete="new-password"
          {...field('confirmPassword')}
        />
      </fieldset>

      <Button type="submit" loading={isSubmitting}>
        {isSubmitting ? 'Creating your account…' : 'Create account'}
      </Button>
    </form>
  );
}
