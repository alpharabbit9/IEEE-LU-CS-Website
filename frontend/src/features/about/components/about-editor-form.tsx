'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { Eye, PenLine } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { RichTextEditor } from '@/components/shared/rich-text-editor';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { CARD } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useNotify } from '@/components/ui/toast';
import { settingsErrorMessage } from '@/features/settings/error-messages';
import { useSaveAbout } from '../hooks/use-about-content';
import {
  type AboutValues,
  aboutSchema,
  MAX_DESCRIPTION,
  toContent,
  toInput,
  toValues,
} from '../schemas';
import type { AboutSection, AdminAboutContent } from '../types';
import { AboutSections } from './about-sections';
import { cn } from '@/lib/utils';

const GROUPS: readonly {
  title: string;
  fields: readonly { name: AboutSection; label: string; hint: string }[];
}[] = [
  {
    title: 'Introduction',
    fields: [
      {
        name: 'intro',
        label: 'Who we are',
        hint: 'A few paragraphs that introduce the chapter.',
      },
      {
        name: 'affiliation',
        label: 'IEEE Computer Society',
        hint: 'How the chapter belongs to the IEEE Computer Society.',
      },
      {
        name: 'university',
        label: 'Leading University',
        hint: 'The chapter’s place at Leading University.',
      },
    ],
  },
  {
    title: 'Purpose',
    fields: [
      { name: 'mission', label: 'Mission', hint: 'What the chapter does.' },
      { name: 'vision', label: 'Vision', hint: 'What it works towards.' },
      {
        name: 'objectives',
        label: 'Objectives',
        hint: 'A numbered list works well here.',
      },
    ],
  },
];

const PANEL = cn(CARD, 'flex flex-col gap-lg p-lg');

/** Everything on the About page, with a preview built from the same components as the page. */
export function AboutEditorForm({ content }: { content: AdminAboutContent }) {
  const save = useSaveAbout();
  const notify = useNotify();
  const [formError, setFormError] = useState<string | null>(null);
  const [preview, setPreview] = useState<AboutValues | null>(null);
  const {
    control,
    register,
    handleSubmit,
    reset,
    getValues,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<AboutValues>({
    resolver: zodResolver(aboutSchema),
    defaultValues: toValues(content),
  });

  useEffect(() => {
    if (!isDirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [isDirty]);

  const onSubmit = handleSubmit(
    async (values) => {
      setFormError(null);
      try {
        reset(toValues(await save.mutateAsync(toInput(values))));
        notify('About page saved', 'The public page now shows the new text.');
      } catch (error) {
        setFormError(settingsErrorMessage(error));
      }
    },
    () => {
      // The highlighted field may be hidden behind the preview.
      setPreview(null);
      setFormError('Check the highlighted fields.');
    },
  );

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-lg">
      <div aria-live="polite">
        {formError && <Alert variant="error">{formError}</Alert>}
      </div>

      {preview && (
        <section
          aria-label="Preview"
          className="overflow-hidden rounded-md border border-border bg-page"
        >
          <AboutSections content={toContent(preview)} />
        </section>
      )}

      <div hidden={preview !== null}>
        <div className="flex flex-col gap-lg">
          {GROUPS.map(({ title, fields }) => (
            <section key={title} className={PANEL}>
              <h2 className="type-h3 text-primary">{title}</h2>
              {fields.map(({ name, label, hint }) => {
                const error = errors[name]?.message;
                const labelId = `about-${name}-label`;
                const hintId = `about-${name}-hint`;
                const errorId = `about-${name}-error`;
                return (
                  <div key={name} className="flex flex-col gap-xs">
                    <span
                      id={labelId}
                      className="type-body font-medium text-primary"
                    >
                      {label}
                    </span>
                    <Controller
                      control={control}
                      name={name}
                      render={({ field }) => (
                        <RichTextEditor
                          id={`about-${name}`}
                          labelledBy={labelId}
                          label={label}
                          describedBy={error ? `${hintId} ${errorId}` : hintId}
                          invalid={error !== undefined}
                          value={field.value}
                          onChange={field.onChange}
                        />
                      )}
                    />
                    <p id={hintId} className="type-small text-muted">
                      {hint} Leave empty to hide this part.
                    </p>
                    {error && (
                      <p id={errorId} className="type-small text-danger-500">
                        {error}
                      </p>
                    )}
                  </div>
                );
              })}
            </section>
          ))}

          <section className={PANEL}>
            <div className="flex flex-col gap-xs">
              <h2 className="type-h3 text-primary">What we do</h2>
              <p className="type-body text-secondary">
                The nine cards always show. Add a sentence to each to say more.
              </p>
            </div>
            <div className="grid gap-md sm:grid-cols-2">
              {content.activities.map(({ key, title }, index) => {
                const id = `about-activity-${key}`;
                const error = errors.activities?.[index]?.description?.message;
                return (
                  <div key={key} className="flex flex-col gap-xs">
                    <Label htmlFor={id}>{title}</Label>
                    <Textarea
                      id={id}
                      maxLength={MAX_DESCRIPTION}
                      aria-invalid={error ? true : undefined}
                      aria-describedby={error ? `${id}-error` : undefined}
                      {...register(`activities.${index}.description`)}
                    />
                    {error && (
                      <p
                        id={`${id}-error`}
                        className="type-small text-danger-500"
                      >
                        {error}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      </div>

      <div className="sticky bottom-0 z-10 flex flex-wrap items-center justify-end gap-sm border-t border-border bg-page py-md">
        <p role="status" className="mr-auto type-small text-secondary">
          {isDirty ? 'You have unsaved changes.' : 'All changes saved.'}
        </p>
        <Button
          variant="secondary"
          onClick={() => setPreview(preview ? null : getValues())}
        >
          {preview ? (
            <PenLine aria-hidden strokeWidth={1.5} className="size-5" />
          ) : (
            <Eye aria-hidden strokeWidth={1.5} className="size-5" />
          )}
          {preview ? 'Back to editing' : 'Preview'}
        </Button>
        <Button
          type="submit"
          loading={isSubmitting}
          disabled={!isDirty && !isSubmitting}
        >
          {isSubmitting ? 'Saving…' : 'Save changes'}
        </Button>
      </div>
    </form>
  );
}
