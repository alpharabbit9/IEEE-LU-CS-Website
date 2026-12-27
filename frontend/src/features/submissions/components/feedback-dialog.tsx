'use client';

import { type FormEvent, useState } from 'react';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { TextareaField } from '@/components/ui/form';
import { useNotify } from '@/components/ui/toast';
import { submissionErrorMessage } from '../error-messages';
import { useReview } from '../hooks/use-review-queue';
import type { SubmissionDetail } from '../types';

const TEXTS = {
  return: {
    trigger: 'Ask for changes',
    title: 'Ask for changes?',
    text: 'The author can edit it and submit it again.',
    label: 'What should change?',
    confirm: 'Send back',
    done: 'Sent back to the author',
  },
  reject: {
    trigger: 'Reject',
    title: 'Reject this submission?',
    text: 'This is final. If it only needs corrections, ask for changes instead.',
    label: 'Why is it not accepted?',
    confirm: 'Reject',
    done: 'Submission rejected',
  },
} as const;

/** SUB-02: both need a note, which the author reads. */
export function FeedbackDialog({
  submission: { id, title },
  step,
}: {
  submission: SubmissionDetail;
  step: keyof typeof TEXTS;
}) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string>();
  const review = useReview(id);
  const notify = useNotify();
  const text = TEXTS[step];

  const send = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    event.stopPropagation();
    const feedback = String(
      new FormData(event.currentTarget).get('feedback') ?? '',
    ).trim();
    if (feedback.length < 3) {
      setError('Write a short note for the author.');
      return;
    }
    setError(undefined);
    try {
      await review.mutateAsync({ step, feedback });
    } catch {
      // Shown below from the mutation itself.
      return;
    }
    setOpen(false);
    notify(text.done, title);
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        setError(undefined);
        review.reset();
      }}
    >
      <DialogTrigger
        render={
          <Button variant={step === 'return' ? 'secondary' : 'ghost'}>
            {text.trigger}
          </Button>
        }
      />
      <DialogContent>
        <DialogTitle>{text.title}</DialogTitle>
        <DialogDescription>{text.text}</DialogDescription>
        <form noValidate onSubmit={send} className="flex flex-col gap-md">
          <TextareaField
            name="feedback"
            label={text.label}
            rows={4}
            maxLength={2000}
            required
            hint="The author reads this on the website and by email."
            error={error}
          />
          <div aria-live="polite" className="empty:hidden">
            {review.isError && (
              <Alert variant="error">
                {submissionErrorMessage(review.error)}
              </Alert>
            )}
          </div>
          <DialogFooter>
            <DialogClose render={<Button variant="secondary" />}>
              Cancel
            </DialogClose>
            <Button
              type="submit"
              variant={step === 'reject' ? 'destructive' : 'primary'}
              loading={review.isPending}
            >
              {review.isPending ? 'Saving…' : text.confirm}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
