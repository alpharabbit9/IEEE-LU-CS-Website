'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { CalendarClock, CircleCheck, Lock, Ticket } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { type ComponentProps, useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { IconTile } from '@/components/shared/icon-tile';
import { Alert } from '@/components/ui/alert';
import { Button, buttonClassName } from '@/components/ui/button';
import { FormField } from '@/components/ui/form';
import { useFormTimer } from '@/hooks/use-form-timer';
import { ApiError } from '@/lib/api/api-error';
import { browserApi } from '@/lib/api/browser-client';
import { registrationErrorMessage } from '../../error-messages';
import {
  EMPTY_REGISTRATION,
  FIELD_LABELS,
  registrationSchema,
  type RegistrationValues,
} from '../../registration-form';
import type { PublicRegistration, RegistrationFieldKey } from '../../types';
import { registrationText } from './registration-block';

const INPUTS: Record<
  RegistrationFieldKey,
  Partial<ComponentProps<typeof FormField>>
> = {
  name: { autoComplete: 'name', maxLength: 120 },
  email: {
    type: 'email',
    autoComplete: 'email',
    maxLength: 254,
    hint: 'Your confirmation goes to this address.',
  },
  studentId: { autoComplete: 'off', spellCheck: false, maxLength: 32 },
  department: { autoComplete: 'off', maxLength: 100, hint: 'For example CSE.' },
  batch: { autoComplete: 'off', maxLength: 20, hint: 'For example 62.' },
  phone: { type: 'tel', autoComplete: 'tel', maxLength: 30 },
};

export interface RegistrationFormProps {
  slug: string;
  title: string;
  registration: PublicRegistration;
  /** From the profile of a signed-in member (EVT-15). */
  prefill: Partial<RegistrationValues> | null;
}

/**
 * EVT-11, EVT-13, EVT-15. When the last place goes to someone else while this form is being filled
 * in, the page is read again and shows the new state.
 */
export function RegistrationForm(props: RegistrationFormProps) {
  const [sentTo, setSentTo] = useState<string | null>(null);
  if (sentTo) return <Registered {...props} email={sentTo} />;
  if (props.registration.status !== 'OPEN') return <NotOpen {...props} />;
  return <Fields {...props} onSent={setSentTo} />;
}

function Fields({
  slug,
  registration: { fields },
  prefill,
  onSent,
}: RegistrationFormProps & { onSent: (email: string) => void }) {
  const router = useRouter();
  const elapsedMs = useFormTimer();
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<RegistrationValues>({
    resolver: zodResolver(registrationSchema(fields)),
    defaultValues: { ...EMPTY_REGISTRATION, ...prefill },
  });

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      await browserApi(`/events/${slug}/registrations`, {
        method: 'POST',
        body: {
          ...Object.fromEntries(fields.map(({ key }) => [key, values[key]])),
          extraInfo: values.extraInfo,
          elapsedMs: elapsedMs(),
        },
      });
      onSent(values.email);
      router.refresh();
    } catch (error) {
      setFormError(registrationErrorMessage(error));
      if (!(error instanceof ApiError)) return;
      if (
        error.code === 'EVENT_CAPACITY_REACHED' ||
        error.code === 'EVENT_REGISTRATION_NOT_OPEN'
      ) {
        router.refresh();
      }
      for (const { field, messages } of error.details ?? []) {
        if (field in EMPTY_REGISTRATION) {
          setError(field as keyof RegistrationValues, { message: messages[0] });
        }
      }
    }
  });

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-lg">
      {prefill && (
        <p className="rounded-sm bg-primary-50 px-md py-sm type-small text-on-primary">
          Filled in from your profile. Changes here do not change your profile.
        </p>
      )}
      <div className="grid gap-md sm:grid-cols-2">
        {fields.map(({ key, isRequired }) => (
          <div key={key} className={key === 'name' ? 'sm:col-span-2' : ''}>
            <FormField
              label={`${FIELD_LABELS[key]}${isRequired ? '' : ' (optional)'}`}
              aria-required={isRequired || undefined}
              {...INPUTS[key]}
              error={errors[key]?.message}
              {...register(key)}
            />
          </div>
        ))}
      </div>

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
          Only the organisers of the event see these details.
        </p>
        <Button type="submit" loading={isSubmitting}>
          {isSubmitting ? 'Registering…' : 'Register'}
        </Button>
      </div>
    </form>
  );
}

function Registered({
  slug,
  title,
  email,
}: RegistrationFormProps & { email: string }) {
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
        You are registered
      </h2>
      <p className="type-body text-pretty text-secondary">
        See you at {title}. A confirmation is on its way to{' '}
        <strong className="font-medium break-all text-primary">{email}</strong>.
      </p>
      <Link href={`/events/${slug}`} className={buttonClassName('secondary')}>
        Back to the event
      </Link>
    </div>
  );
}

const NOT_OPEN = {
  COMING_SOON: [CalendarClock, 'Not open yet'],
  FULL: [Ticket, 'All places are taken'],
  CLOSED: [Lock, 'Registration is closed'],
} as const;

function NotOpen({ slug, registration }: RegistrationFormProps) {
  const { status } = registration;
  if (status === 'OPEN') return null;
  const [Icon, title] = NOT_OPEN[status];
  return (
    <div
      role="status"
      className="animate-enter flex flex-col items-start gap-md py-lg"
    >
      <IconTile tone="neutral" className="rounded-pill">
        <Icon strokeWidth={1.5} />
      </IconTile>
      <h2 className="type-h2 text-primary">{title}</h2>
      <p className="type-body text-secondary">
        {registrationText(registration)}
      </p>
      <Link href={`/events/${slug}`} className={buttonClassName('secondary')}>
        Back to the event
      </Link>
    </div>
  );
}
