'use client';

import { ExternalLink, FileLock2 } from 'lucide-react';
import type { ReactNode } from 'react';
import { Alert } from '@/components/ui/alert';
import { Button, buttonClassName } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { TEXT_LINK } from '@/components/ui/text-link';
import {
  useProofLink,
  useReviewedAchievement,
} from '@/features/submissions/hooks/use-review-queue';
import type { SubmissionStatus } from '@/features/submissions/types';
import { formatDay } from '@/lib/dates';
import { cn } from '@/lib/utils';
import { EditAchievementDialog } from './edit-achievement-dialog';

/** The part of the review panel that knows what an achievement is, with its private proof (ACH-04). */
export function AchievementReview({
  id,
  status,
}: {
  id: string;
  status: SubmissionStatus;
}) {
  const { data, isError } = useReviewedAchievement(id);
  if (isError) {
    return (
      <Alert variant="error">
        We could not load the achievement. Try again in a moment.
      </Alert>
    );
  }
  if (!data) return <Skeleton className="h-40 w-full" />;
  const inReview = status === 'SUBMITTED' || status === 'UNDER_REVIEW';
  return (
    <>
      <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-md gap-y-sm type-small">
        <Row label="Category">{data.category.name}</Row>
        <Row label="Date">{formatDay(data.achievementDate)}</Row>
        {data.rank && <Row label="Rank">{data.rank}</Row>}
        {data.eventName && <Row label="Event">{data.eventName}</Row>}
        {data.issuer && <Row label="Given by">{data.issuer}</Row>}
        {data.project && <Row label="Project">{data.project.title}</Row>}
        {data.proofUrl && (
          <Row label="Proof link">
            <a
              href={data.proofUrl}
              target="_blank"
              rel="noopener noreferrer nofollow"
              className={cn(TEXT_LINK, 'break-all')}
            >
              {data.proofUrl}
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
          </Row>
        )}
      </dl>
      {data.description && (
        <p className="type-body break-words whitespace-pre-wrap text-secondary">
          {data.description}
        </p>
      )}
      {data.hasProofFile && <Proof id={id} open={inReview} />}
      {!data.hasProofFile && !data.proofUrl && inReview && (
        <p className="type-small text-muted">The author sent no proof.</p>
      )}
      {(inReview || status === 'APPROVED') && (
        <div>
          <EditAchievementDialog
            achievement={data}
            trigger={<Button variant="secondary">Edit the text</Button>}
          />
        </div>
      )}
    </>
  );
}

function Proof({ id, open }: { id: string; open: boolean }) {
  const { data, isError } = useProofLink(id, open);
  return (
    <div className="flex flex-wrap items-center gap-md rounded-sm bg-page px-md py-sm">
      <FileLock2
        aria-hidden
        strokeWidth={1.5}
        className="size-5 text-secondary"
      />
      <p className="min-w-0 flex-1 type-small text-secondary">
        {open
          ? 'A private proof file, for reviewers only.'
          : 'The proof file is locked, since the review is over.'}
      </p>
      {open && data && (
        <a
          href={data.url}
          target="_blank"
          rel="noopener noreferrer"
          className={buttonClassName('secondary')}
        >
          <ExternalLink aria-hidden strokeWidth={1.5} className="size-5" />
          Open the proof
          <span className="sr-only"> (opens in a new tab)</span>
        </a>
      )}
      {open && isError && (
        <p className="w-full type-small text-danger-500">
          The file could not be opened. Close this panel and try again.
        </p>
      )}
    </div>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <>
      <dt className="text-muted">{label}</dt>
      <dd className="break-words text-primary">{children}</dd>
    </>
  );
}
