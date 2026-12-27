'use client';

import { CircleCheck, ClipboardCheck } from 'lucide-react';
import Link from 'next/link';
import { EmptyList } from '@/components/shared/empty-list';
import { Alert } from '@/components/ui/alert';
import { CARD } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { TEXT_LINK } from '@/components/ui/text-link';
import { formatWhen } from '@/lib/dates';
import { cn } from '@/lib/utils';
import { useReviewQueue } from '../hooks/use-review-queue';

/** The Overview's "Pending submissions" widget (ADM-02): how many wait, longest first. */
export function PendingSubmissions() {
  const { data, isPending, isError } = useReviewQueue({
    search: '',
    type: '',
    status: '',
    page: 1,
    pageSize: 5,
  });
  return (
    <section
      aria-labelledby="pending-submissions-heading"
      className={cn(CARD, 'flex flex-col gap-md p-lg')}
    >
      <div className="flex items-baseline justify-between gap-md">
        <h2
          id="pending-submissions-heading"
          className="flex items-center gap-sm type-h3 text-primary"
        >
          <ClipboardCheck
            aria-hidden
            strokeWidth={1.5}
            className="size-5 text-muted"
          />
          Pending submissions
        </h2>
        <Link
          href="/dashboard/submissions"
          className={cn(TEXT_LINK, 'type-small shrink-0')}
        >
          View submissions
        </Link>
      </div>
      {isPending && (
        <div className="flex flex-col gap-sm">
          <span className="sr-only" role="status">
            Loading pending submissions…
          </span>
          <Skeleton className="h-10 w-16" />
          <Skeleton className="h-6 w-full" />
        </div>
      )}
      {isError && (
        <Alert variant="error">
          We could not load the submissions. Try again in a moment.
        </Alert>
      )}
      {data?.total === 0 && (
        <EmptyList icon={CircleCheck} isInset>
          Nothing is waiting for a decision.
        </EmptyList>
      )}
      {data && data.items.length > 0 && (
        <>
          <p className="flex items-baseline gap-sm">
            <span className="type-h1 text-primary tabular-nums">
              {data.total}
            </span>
            <span className="type-body text-secondary">
              waiting for a decision
            </span>
          </p>
          <ul className="flex flex-col divide-y divide-border">
            {data.items.map(({ id, title, author, submittedAt }) => (
              <li
                key={id}
                className="flex justify-between gap-md py-sm last:pb-0"
              >
                <span className="min-w-0 truncate type-small text-primary">
                  {title}, {author.name}
                </span>
                {submittedAt && (
                  <time
                    dateTime={submittedAt}
                    className="type-caption whitespace-nowrap text-muted"
                  >
                    {formatWhen(submittedAt)}
                  </time>
                )}
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
