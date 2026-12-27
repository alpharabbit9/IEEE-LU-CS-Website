'use client';

import { MessageSquareText, Send } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { type ReactNode, useEffect, useState } from 'react';
import type { FieldValues, UseFormReturn } from 'react-hook-form';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { submissionErrorMessage } from '../error-messages';
import { showApiErrors } from '../form-errors';
import {
  type Attachment,
  AttachmentError,
  type ContentPath,
  type MyContent,
  useSaveContent,
} from '../hooks/use-content';
import { useSubmitSubmission } from '../hooks/use-my-submissions';

/**
 * The frame around the fields of a post, project or publication: keep as a draft, or send to the
 * reviewers (SUB-03). Once stored, the page moves to the address of the draft, so a reload
 * continues it.
 */
export function AuthorForm<Values extends FieldValues>({
  path,
  saved,
  form,
  toBody,
  attachments = [],
  problem,
  onStored,
  children,
}: {
  path: ContentPath;
  saved?: MyContent;
  form: UseFormReturn<Values>;
  toBody: (values: Values) => object;
  attachments?: Attachment[];
  /** What keeps the form from being sent although its fields are fine. */
  problem?: string | null;
  /** Text and files are stored: the form can forget the files it holds. */
  onStored?: (stored: MyContent) => void;
  children: ReactNode;
}) {
  // Set as soon as it exists, so trying again after a half success changes it instead of adding one.
  const [id, setId] = useState(saved?.id);
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState<'draft' | 'review' | null>(null);
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const save = useSaveContent(path);
  const submit = useSubmitSubmission();
  const router = useRouter();
  const { isDirty } = form.formState;
  const hasChanges = (isDirty || attachments.length > 0) && sending === null;

  useEffect(() => {
    if (!hasChanges) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [hasChanges]);

  const send = (goal: 'draft' | 'review') =>
    form.handleSubmit(async (values) => {
      if (problem || sending) return;
      setError(null);
      setSavedAt(null);
      setSending(goal);
      try {
        const stored = await save.mutateAsync({
          id,
          body: toBody(values),
          attachments,
        });
        setId(stored.id);
        onStored?.(stored);
        form.reset(values);
        if (goal === 'review') {
          await submit.mutateAsync(stored.submissionId);
          router.push('/me/submissions');
          return;
        }
        setSavedAt(
          new Date().toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
          }),
        );
        if (!id) {
          // Only the address changes: the form on the screen stays as it is.
          window.history.replaceState(
            null,
            '',
            `/me/submissions/${path}/${stored.id}`,
          );
        }
      } catch (failure) {
        if (failure instanceof AttachmentError) {
          setId(failure.contentId);
          setError(
            `Your text is saved, but not the file. ${submissionErrorMessage(failure.cause)}`,
          );
        } else {
          setError(submissionErrorMessage(failure));
          showApiErrors(failure, form);
        }
      }
      setSending(null);
    });

  return (
    <form noValidate onSubmit={send('review')} className="flex flex-col gap-lg">
      {saved?.status === 'RETURNED' && saved.feedback && (
        <div className="flex gap-md rounded-md bg-danger-50 p-md">
          <MessageSquareText
            aria-hidden
            strokeWidth={1.5}
            className="mt-xs size-5 shrink-0 text-danger-500"
          />
          <div className="flex min-w-0 flex-col gap-xs">
            <p className="type-small font-medium text-danger-500">
              What the reviewer asks for
            </p>
            <p className="type-body break-words whitespace-pre-wrap text-primary">
              {saved.feedback}
            </p>
          </div>
        </div>
      )}
      {children}
      <div className="sticky bottom-0 z-20 -mx-md flex flex-col gap-sm border-t border-border bg-page px-md py-md">
        <div aria-live="polite" className="empty:hidden">
          {(error ?? problem) && (
            <Alert variant="error">{error ?? problem}</Alert>
          )}
          {savedAt && (
            <p className="type-small text-secondary">
              Saved at {savedAt}. Submit it when it is ready.
            </p>
          )}
        </div>
        <div className="flex flex-col-reverse gap-sm sm:flex-row sm:justify-end">
          <Button
            variant="secondary"
            loading={sending === 'draft'}
            disabled={sending === 'review'}
            onClick={send('draft')}
          >
            {saved?.status === 'RETURNED' ? 'Save for later' : 'Save draft'}
          </Button>
          <Button
            type="submit"
            loading={sending === 'review'}
            disabled={sending === 'draft'}
          >
            <Send aria-hidden strokeWidth={1.5} className="size-5" />
            Submit for review
          </Button>
        </div>
      </div>
    </form>
  );
}
