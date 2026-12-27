'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { CircleCheck } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { IconTile } from '@/components/shared/icon-tile';
import { Alert } from '@/components/ui/alert';
import { Button, buttonClassName } from '@/components/ui/button';
import { FormField, TextareaField } from '@/components/ui/form';
import { useFormTimer } from '@/hooks/use-form-timer';
import { ApiError } from '@/lib/api/api-error';
import { browserApi } from '@/lib/api/browser-client';
import { applyErrorMessage } from '../error-messages';
import { applicationSchema, type ApplicationValues } from '../schemas';

const EMPTY: ApplicationValues = {
  name: '',
  email: '',
  phone: '',
  studentId: '',
  department: '',
  batch: '',
  ieeeMembershipNumber: '',
  interests: '',
  motivation: '',
  extraInfo: '',
};

const LEGEND = 'mb-md type-h3 text-primary';

/** The application to join (APP-01): three short groups, errors beside the fields. */
export function JoinForm() {
  const elapsedMs = useFormTimer();
  const [formError, setFormError] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ApplicationValues>({
    resolver: zodResolver(applicationSchema),
    defaultValues: EMPTY,
  });

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      await browserApi('/applications', {
        method: 'POST',
        body: { ...values, elapsedMs: elapsedMs() },
      });
      setSentTo(values.email);
    } catch (error) {
      setFormError(applyErrorMessage(error));
      const details = error instanceof ApiError ? error.details : undefined;
      for (const { field, messages } of details ?? []) {
        if (field in applicationSchema.shape) {
          setError(field as keyof ApplicationValues, { message: messages[0] });
        }
      }
    }
  });

  if (sentTo) return <Sent email={sentTo} />;

  const field = (name: keyof ApplicationValues, required = true) => ({
    ...register(name),
    error: errors[name]?.message,
    'aria-required': required || undefined,
  });

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-xl">
      <fieldset>
        <legend className={LEGEND}>About you</legend>
        <div className="grid gap-md sm:grid-cols-2">
          <div className="sm:col-span-2">
            <FormField
              label="Full name"
              autoComplete="name"
              maxLength={120}
              {...field('name')}
            />
          </div>
          <FormField
            label="Email"
            type="email"
            autoComplete="email"
            maxLength={254}
            hint="Our decision goes to this address."
            {...field('email')}
          />
          <FormField
            label="Phone"
            type="tel"
            autoComplete="tel"
            maxLength={30}
            {...field('phone')}
          />
        </div>
      </fieldset>

      <fieldset>
        <legend className={LEGEND}>Your studies</legend>
        <div className="grid gap-md sm:grid-cols-2">
          <FormField
            label="Student ID"
            autoComplete="off"
            spellCheck={false}
            maxLength={32}
            {...field('studentId')}
          />
          <FormField
            label="Department"
            autoComplete="off"
            maxLength={100}
            hint="For example CSE."
            {...field('department')}
          />
          <FormField
            label="Batch"
            autoComplete="off"
            maxLength={20}
            hint="For example 62."
            {...field('batch')}
          />
          <FormField
            label="IEEE membership number (optional)"
            autoComplete="off"
            spellCheck={false}
            maxLength={32}
            {...field('ieeeMembershipNumber', false)}
          />
        </div>
      </fieldset>

      <fieldset>
        <legend className={LEGEND}>What brings you here</legend>
        <div className="flex flex-col gap-md">
          <TextareaField
            label="Your interests"
            rows={3}
            maxLength={1000}
            {...field('interests')}
          />
          <TextareaField
            label="Why do you want to join?"
            rows={6}
            maxLength={3000}
            {...field('motivation')}
          />
        </div>
      </fieldset>

      {/* Off screen for everyone; a script that fills every field gives itself away. */}
      <div aria-hidden className="absolute -left-[9999px]">
        <label htmlFor="extraInfo">Leave this empty</label>
        <input
          id="extraInfo"
          tabIndex={-1}
          autoComplete="off"
          {...register('extraInfo')}
        />
      </div>

      <div className="flex flex-col items-start gap-md border-t border-border pt-lg">
        <div aria-live="polite" className="w-full empty:hidden">
          {formError && <Alert variant="error">{formError}</Alert>}
        </div>
        <p className="type-small text-pretty text-muted">
          Only the chapter’s administrators see your application. We keep it for
          our records, whatever the decision.
        </p>
        <Button type="submit" loading={isSubmitting}>
          {isSubmitting ? 'Sending…' : 'Send application'}
        </Button>
      </div>
    </form>
  );
}

function Sent({ email }: { email: string }) {
  const heading = useRef<HTMLHeadingElement>(null);
  // The form and its focused button are gone; keyboard and screen reader users continue here.
  useEffect(() => heading.current?.focus(), []);

  return (
    <div className="animate-enter flex flex-col items-start gap-md py-lg">
      <IconTile tone="success" className="rounded-pill">
        <CircleCheck strokeWidth={1.5} />
      </IconTile>
      <h2
        ref={heading}
        tabIndex={-1}
        className="type-h2 text-primary outline-none"
      >
        We received your application
      </h2>
      <p className="type-body text-pretty text-secondary">
        A confirmation is on its way to{' '}
        <strong className="font-medium break-all text-primary">{email}</strong>.
        We will write to you there when there is a decision.
      </p>
      <Link href="/about" className={buttonClassName('secondary')}>
        Read about the chapter
      </Link>
    </div>
  );
}
