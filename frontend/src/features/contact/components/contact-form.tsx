'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { CircleCheck, Send } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { IconTile } from '@/components/shared/icon-tile';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { FormField, TextareaField } from '@/components/ui/form';
import { useFormTimer } from '@/hooks/use-form-timer';
import { ApiError } from '@/lib/api/api-error';
import { browserApi } from '@/lib/api/browser-client';
import { contactSchema, type ContactValues } from '../schemas';

const EMPTY: ContactValues = {
  name: '',
  email: '',
  subject: '',
  message: '',
  extraInfo: '',
};

function errorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 429) {
      return 'You have sent several messages already. Try again in ten minutes.';
    }
    if (error.code === 'SUBMITTED_TOO_FAST') {
      return 'That was very quick. Please send your message again.';
    }
    if (error.status === 400) return 'Check the highlighted fields.';
  }
  return 'Your message was not sent. Your text is still here; try again in a moment.';
}

/** The contact form (CON-02): inline errors, and a confirmation in its place once sent. */
export function ContactForm() {
  const elapsedMs = useFormTimer();
  const [formError, setFormError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ContactValues>({
    resolver: zodResolver(contactSchema),
    defaultValues: EMPTY,
  });

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      await browserApi('/contact', {
        method: 'POST',
        body: {
          ...values,
          elapsedMs: elapsedMs(),
        },
      });
      reset(EMPTY);
      setSent(true);
    } catch (error) {
      setFormError(errorMessage(error));
      const details = error instanceof ApiError ? error.details : undefined;
      for (const { field, messages } of details ?? []) {
        if (field in contactSchema.shape) {
          setError(field as keyof ContactValues, { message: messages[0] });
        }
      }
    }
  });

  if (sent) return <Sent onAgain={() => setSent(false)} />;

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-md">
      <div aria-live="polite">
        {formError && <Alert variant="error">{formError}</Alert>}
      </div>
      <div className="grid gap-md sm:grid-cols-2">
        <FormField
          label="Your name"
          autoComplete="name"
          aria-required
          maxLength={100}
          error={errors.name?.message}
          {...register('name')}
        />
        <FormField
          label="Email"
          type="email"
          autoComplete="email"
          aria-required
          maxLength={254}
          error={errors.email?.message}
          {...register('email')}
        />
      </div>
      <FormField
        label="Subject"
        autoComplete="off"
        aria-required
        maxLength={150}
        error={errors.subject?.message}
        {...register('subject')}
      />
      <TextareaField
        label="Message"
        rows={7}
        aria-required
        maxLength={5000}
        error={errors.message?.message}
        {...register('message')}
      />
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
      <p className="type-small text-muted">
        We use your name and email address only to answer you.
      </p>
      <Button type="submit" loading={isSubmitting} className="self-start">
        <Send aria-hidden strokeWidth={1.5} className="size-5" />
        {isSubmitting ? 'Sending…' : 'Send message'}
      </Button>
    </form>
  );
}

function Sent({ onAgain }: { onAgain: () => void }) {
  const heading = useRef<HTMLHeadingElement>(null);
  // The form and its focused button are gone; keyboard and screen reader users continue here.
  useEffect(() => heading.current?.focus(), []);

  return (
    <div className="animate-enter flex flex-col items-start gap-md py-lg">
      <IconTile tone="success" className="rounded-pill">
        <CircleCheck strokeWidth={1.5} />
      </IconTile>
      <h3
        ref={heading}
        tabIndex={-1}
        className="type-h2 text-primary outline-none"
      >
        Your message is on its way
      </h3>
      <p className="type-body text-secondary">
        Thank you for writing. We answer by email.
      </p>
      <Button variant="secondary" onClick={onAgain}>
        Write another message
      </Button>
    </div>
  );
}
