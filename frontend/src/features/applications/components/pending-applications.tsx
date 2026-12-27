'use client';

import { CircleCheck, UserRoundPlus } from 'lucide-react';
import Link from 'next/link';
import { EmptyList } from '@/components/shared/empty-list';
import { Alert } from '@/components/ui/alert';
import { CARD } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { TEXT_LINK } from '@/components/ui/text-link';
import { formatWhen } from '@/lib/dates';
import { cn } from '@/lib/utils';
import { useApplications } from '../hooks/use-applications';

/** The Overview's "Pending applications" widget (ADM-02): how many wait, longest first. */
export function PendingApplications() {
  const { data, isPending, isError } = useApplications({
    search: '',
    status: 'OPEN',
    sort: 'oldest',
    page: 1,
    pageSize: 5,
  });

  return (
    <section
      aria-labelledby="pending-applications-heading"
      className={cn(CARD, 'flex flex-col gap-md p-lg')}
    >
      <div className="flex items-baseline justify-between gap-md">
        <h2
          id="pending-applications-heading"
          className="flex items-center gap-sm type-h3 text-primary"
        >
          <UserRoundPlus
            aria-hidden
            strokeWidth={1.5}
            className="size-5 text-muted"
          />
          Pending applications
        </h2>
        <Link
          href="/dashboard/applications"
          className={cn(TEXT_LINK, 'type-small shrink-0')}
        >
          View applications
        </Link>
      </div>
      {isPending && (
        <div className="flex flex-col gap-sm">
          <span className="sr-only" role="status">
            Loading pending applications…
          </span>
          <Skeleton className="h-10 w-16" />
          <Skeleton className="h-6 w-full" />
        </div>
      )}
      {isError && (
        <Alert variant="error">
          We could not load the applications. Try again in a moment.
        </Alert>
      )}
      {data?.total === 0 && (
        <EmptyList icon={CircleCheck} isInset>
          No applications are waiting for a decision.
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
            {data.items.map(({ id, name, createdAt }) => (
              <li
                key={id}
                className="flex justify-between gap-md py-sm last:pb-0"
              >
                <span className="min-w-0 truncate type-small text-primary">
                  {name}
                </span>
                <time
                  dateTime={createdAt}
                  className="type-caption whitespace-nowrap text-muted"
                >
                  {formatWhen(createdAt)}
                </time>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
