'use client';

import type { ReactNode } from 'react';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet';
import { Skeleton } from '@/components/ui/skeleton';
import { TEXT_LINK } from '@/components/ui/text-link';
import { formatWhen } from '@/lib/dates';
import { cn } from '@/lib/utils';
import { reviewErrorMessage } from '../error-messages';
import {
  useApplication,
  useReviewApplication,
} from '../hooks/use-applications';
import type { ApplicationDetail } from '../types';
import { ApplicationStatusBadge } from './application-status-badge';
import { ApproveDialog, RejectDialog } from './review-dialog';

/** One application in full, with the steps its status allows (APP-02). */
export function ApplicationPanel({
  id,
  canReview,
  onClose,
}: {
  id: string | null;
  canReview: boolean;
  onClose: () => void;
}) {
  const { data, isPending, isError } = useApplication(id);
  return (
    <Sheet open={id !== null} onOpenChange={(open) => !open && onClose()}>
      {id !== null && (
        <SheetContent side="right" closeLabel="Close application">
          <SheetTitle className="pr-2xl break-words">
            {data?.name ?? 'Application'}
          </SheetTitle>
          {isPending && (
            <div className="flex flex-col gap-sm">
              <span className="sr-only" role="status">
                Loading the application…
              </span>
              <Skeleton className="h-6 w-1/2" />
              <Skeleton className="h-40 w-full" />
            </div>
          )}
          {isError && (
            <Alert variant="error">
              We could not load this application. Try again in a moment.
            </Alert>
          )}
          {data && <Details application={data} canReview={canReview} />}
        </SheetContent>
      )}
    </Sheet>
  );
}

function Details({
  application,
  canReview,
}: {
  application: ApplicationDetail;
  canReview: boolean;
}) {
  const { status, reviewedAt, reviewedBy, reviewNotes } = application;
  return (
    <>
      <div className="flex flex-wrap items-center gap-sm" aria-live="polite">
        <ApplicationStatusBadge status={status} />
        {reviewedAt && (
          <span className="type-small text-muted">
            {reviewedBy ?? 'Unknown account'}, {formatWhen(reviewedAt)}
          </span>
        )}
      </div>
      <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-md gap-y-sm type-small">
        <Row label="Applied">{formatWhen(application.createdAt)}</Row>
        <Row label="Email">
          <a
            href={`mailto:${application.email}`}
            className={cn(TEXT_LINK, 'break-all')}
          >
            {application.email}
          </a>
        </Row>
        <Row label="Phone">{application.phone}</Row>
        <Row label="Student ID">{application.studentId}</Row>
        <Row label="Department">{application.department}</Row>
        <Row label="Batch">{application.batch}</Row>
        <Row label="IEEE number">
          {application.ieeeMembershipNumber ?? 'Not given'}
        </Row>
      </dl>
      <Answer title="Interests">{application.interests}</Answer>
      <Answer title="Why they want to join">{application.motivation}</Answer>
      {reviewNotes && <Answer title="Note">{reviewNotes}</Answer>}
      {canReview && <Actions application={application} />}
    </>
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

function Answer({ title, children }: { title: string; children: string }) {
  return (
    <section className="flex flex-col gap-xs border-t border-border pt-md">
      <h3 className="type-h4 text-primary">{title}</h3>
      <p className="type-body break-words whitespace-pre-wrap text-secondary">
        {children}
      </p>
    </section>
  );
}

function Actions({ application }: { application: ApplicationDetail }) {
  const review = useReviewApplication(application.id);
  if (application.status === 'SUBMITTED') {
    return (
      <div className="flex flex-col items-start gap-md border-t border-border pt-md">
        {review.isError && (
          <Alert variant="error">{reviewErrorMessage(review.error)}</Alert>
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
  if (application.status === 'UNDER_REVIEW') {
    return (
      <div className="flex flex-wrap gap-sm border-t border-border pt-md">
        <ApproveDialog application={application} />
        <RejectDialog application={application} />
      </div>
    );
  }
  return null;
}
