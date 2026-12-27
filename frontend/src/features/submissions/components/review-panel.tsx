'use client';

import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/shared/confirm-dialog';
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet';
import { Skeleton } from '@/components/ui/skeleton';
import { useNotify } from '@/components/ui/toast';
import { AchievementReview } from '@/features/achievements/components/achievement-review';
import { PostReview } from '@/features/posts/components/post-review';
import { ProjectReview } from '@/features/projects/components/project-review';
import { PublicationReview } from '@/features/publications/components/publication-review';
import { formatWhen } from '@/lib/dates';
import { submissionErrorMessage } from '../error-messages';
import { useReview, useSubmission } from '../hooks/use-review-queue';
import { STATUS_LABELS, type SubmissionDetail } from '../types';
import { FeedbackDialog } from './feedback-dialog';
import { SubmissionStatusBadge } from './submission-status-badge';

/** One submission in full, with the steps its state allows. */
export function ReviewPanel({
  id,
  onClose,
}: {
  id: string | null;
  onClose: () => void;
}) {
  const { data, isPending, isError } = useSubmission(id);
  return (
    <Sheet open={id !== null} onOpenChange={(open) => !open && onClose()}>
      {id !== null && (
        <SheetContent side="right" closeLabel="Close submission">
          <SheetTitle className="pr-2xl break-words">
            {data?.title ?? 'Submission'}
          </SheetTitle>
          {isPending && (
            <div className="flex flex-col gap-sm">
              <span className="sr-only" role="status">
                Loading the submission…
              </span>
              <Skeleton className="h-6 w-1/2" />
              <Skeleton className="h-40 w-full" />
            </div>
          )}
          {isError && (
            <Alert variant="error">
              We could not load this submission. Try again in a moment.
            </Alert>
          )}
          {data && <Details submission={data} />}
        </SheetContent>
      )}
    </Sheet>
  );
}

function Details({ submission }: { submission: SubmissionDetail }) {
  return (
    <>
      <div className="flex flex-wrap items-center gap-sm" aria-live="polite">
        <SubmissionStatusBadge status={submission.status} />
        <span className="type-small text-muted">
          by {submission.author.name}
        </span>
      </div>
      {/* Each content type brings its own part; the workflow around it is the same (SUB-07). */}
      {submission.contentType === 'ACHIEVEMENT' && (
        <AchievementReview
          id={submission.contentId}
          status={submission.status}
        />
      )}
      {submission.contentType === 'POST' && (
        <PostReview id={submission.contentId} status={submission.status} />
      )}
      {submission.contentType === 'PROJECT' && (
        <ProjectReview id={submission.contentId} status={submission.status} />
      )}
      {submission.contentType === 'PUBLICATION' && (
        <PublicationReview
          id={submission.contentId}
          status={submission.status}
          canPublish={submission.canPublish}
        />
      )}
      <Actions submission={submission} />
      <section className="flex flex-col gap-sm border-t border-border pt-md">
        <h3 className="type-h4 text-primary">History</h3>
        <ol className="flex flex-col gap-md">
          {submission.history.map((step) => (
            <li
              key={`${step.to}-${step.changedAt}`}
              className="flex flex-col gap-xs type-small"
            >
              <span className="text-primary">
                <span className="font-medium">{STATUS_LABELS[step.to]}</span>
                {' · '}
                {step.changedBy ?? 'Unknown account'}
              </span>
              <time
                dateTime={step.changedAt}
                className="text-muted tabular-nums"
              >
                {formatWhen(step.changedAt)}
              </time>
              {step.feedback && (
                <span className="break-words whitespace-pre-wrap text-secondary">
                  {step.feedback}
                </span>
              )}
            </li>
          ))}
        </ol>
      </section>
    </>
  );
}

function Actions({ submission }: { submission: SubmissionDetail }) {
  const { id, status, title, canPublish } = submission;
  const review = useReview(id);
  const notify = useNotify();
  if (status === 'SUBMITTED') {
    return (
      <div className="flex flex-col items-start gap-md border-t border-border pt-md">
        {review.isError && (
          <Alert variant="error">{submissionErrorMessage(review.error)}</Alert>
        )}
        <Button
          loading={review.isPending}
          onClick={() => review.mutate({ step: 'start-review' })}
        >
          {review.isPending ? 'Saving…' : 'Start review'}
        </Button>
      </div>
    );
  }
  if (status === 'UNDER_REVIEW') {
    return (
      <div className="flex flex-wrap gap-sm border-t border-border pt-md">
        {canPublish && (
          <ConfirmDialog
            key="approve"
            trigger={<Button>Approve</Button>}
            title="Approve and publish?"
            text={`“${title}” appears on the website at once, and its author is told.`}
            confirm="Approve and publish"
            onConfirm={async () => {
              await review.mutateAsync({ step: 'approve' });
              notify('Approved and published', title);
            }}
            errorMessage={submissionErrorMessage}
          />
        )}
        <FeedbackDialog submission={submission} step="return" />
        <FeedbackDialog submission={submission} step="reject" />
      </div>
    );
  }
  if (canPublish && (status === 'APPROVED' || status === 'ARCHIVED')) {
    const isPublic = status === 'APPROVED';
    return (
      <div className="border-t border-border pt-md">
        <ConfirmDialog
          // A dialog of its own per action: one that is closing must not turn into the next.
          key={status}
          trigger={
            <Button variant="secondary">
              {isPublic ? 'Take off the website' : 'Publish again'}
            </Button>
          }
          title={
            isPublic ? 'Take this off the website?' : 'Publish this again?'
          }
          text={
            isPublic
              ? `Visitors no longer see “${title}”. It stays on record and can come back.`
              : `“${title}” appears on the website again.`
          }
          confirm={isPublic ? 'Take off the website' : 'Publish again'}
          destructive={isPublic}
          onConfirm={async () => {
            await review.mutateAsync({
              step: isPublic ? 'archive' : 'approve',
            });
            notify(isPublic ? 'Off the website' : 'Published again', title);
          }}
          errorMessage={submissionErrorMessage}
        />
      </div>
    );
  }
  return null;
}
