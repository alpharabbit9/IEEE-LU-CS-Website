'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { Send } from 'lucide-react';
import { type ReactElement, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { useNotify } from '@/components/ui/toast';
import { submissionErrorMessage } from '@/features/submissions/error-messages';
import {
  ProofNotSavedError,
  useMyAchievement,
  useSaveAchievement,
  useSubmitSubmission,
} from '@/features/submissions/hooks/use-my-submissions';
import { showFieldErrors } from '../form-errors';
import {
  achievementSchema,
  type AchievementValues,
  toBody,
  toValues,
} from '../schema';
import type { MyAchievement } from '../types';
import { AchievementFields } from './achievement-fields';
import { ProofField, proofProblem } from './proof-field';

/** Writes an achievement, or changes one that is still a draft or came back (ACH-02, SUB-03). */
export function MyAchievementDialog({
  id,
  trigger,
}: {
  /** Absent for a new one. */
  id?: string;
  trigger: ReactElement;
}) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={trigger} />
      <DialogContent className="overscroll-contain sm:max-w-160">
        <DialogTitle>{id ? 'Edit achievement' : 'Add achievement'}</DialogTitle>
        <DialogDescription>
          A reviewer reads it first. Once approved, it appears on your profile
          and on the achievements page.
        </DialogDescription>
        {id ? (
          <Loaded id={id} onDone={() => setOpen(false)} />
        ) : (
          <AchievementForm onDone={() => setOpen(false)} />
        )}
      </DialogContent>
    </Dialog>
  );
}

function Loaded({ id, onDone }: { id: string; onDone: () => void }) {
  const { data, isError } = useMyAchievement(id);
  if (isError) {
    return (
      <Alert variant="error">
        We could not load this achievement. Try again in a moment.
      </Alert>
    );
  }
  if (!data) {
    return (
      <div className="flex flex-col gap-md">
        <span className="sr-only" role="status">
          Loading the achievement…
        </span>
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-40 w-full" />
      </div>
    );
  }
  return <AchievementForm saved={data} onDone={onDone} />;
}

function AchievementForm({
  saved,
  onDone,
}: {
  saved?: MyAchievement;
  onDone: () => void;
}) {
  // Set as soon as it exists, so trying again after a half success changes it instead of adding one.
  const [id, setId] = useState(saved?.id);
  const [proof, setProof] = useState<File | null>();
  const [formError, setFormError] = useState<string | null>(null);
  const [sending, setSending] = useState<'draft' | 'review' | null>(null);
  const save = useSaveAchievement();
  const submit = useSubmitSubmission();
  const notify = useNotify();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<AchievementValues>({
    resolver: zodResolver(achievementSchema),
    defaultValues: toValues(saved),
  });
  const proofError = proof ? proofProblem(proof) : null;

  const send = (goal: 'draft' | 'review') =>
    handleSubmit(async (values) => {
      if (proofError || sending) return;
      setFormError(null);
      setSending(goal);
      try {
        const stored = await save.mutateAsync({
          id,
          body: toBody(values),
          proof,
        });
        setId(stored.id);
        if (goal === 'review') await submit.mutateAsync(stored.submissionId);
      } catch (error) {
        setSending(null);
        if (error instanceof ProofNotSavedError) {
          setId(error.achievementId);
          setFormError(
            `Your text is saved, but not the file. ${submissionErrorMessage(error.cause)}`,
          );
          return;
        }
        setFormError(submissionErrorMessage(error));
        showFieldErrors(error, setError);
        return;
      }
      if (goal === 'review') {
        notify('Submitted for review', 'We tell you as soon as it is decided.');
      } else {
        notify('Draft saved', 'Submit it when it is ready.');
      }
      onDone();
    });

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.stopPropagation();
        return send('review')(event);
      }}
      className="flex flex-col gap-md"
    >
      {saved?.status === 'RETURNED' && saved.feedback && (
        <div className="flex flex-col gap-xs rounded-sm bg-danger-50 px-md py-sm">
          <p className="type-small font-medium text-danger-500">
            What the reviewer asks for
          </p>
          <p className="type-body break-words whitespace-pre-wrap text-primary">
            {saved.feedback}
          </p>
        </div>
      )}
      <AchievementFields
        register={register}
        errors={errors}
        kept={saved?.category}
        projects="/me/projects/options"
        keptProject={saved?.project}
      />
      <ProofField
        saved={saved?.hasProofFile ?? false}
        value={proof}
        error={proofError}
        onChange={setProof}
      />
      <div aria-live="polite" className="empty:hidden">
        {formError && <Alert variant="error">{formError}</Alert>}
      </div>
      <DialogFooter>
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
      </DialogFooter>
    </form>
  );
}
