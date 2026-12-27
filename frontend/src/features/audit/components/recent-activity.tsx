'use client';

import { Activity, History } from 'lucide-react';
import Link from 'next/link';
import { EmptyList } from '@/components/shared/empty-list';
import { Alert } from '@/components/ui/alert';
import { CARD } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { TEXT_LINK } from '@/components/ui/text-link';
import { cn } from '@/lib/utils';
import { useAuditLogs } from '../hooks/use-audit-logs';
import { formatWhen } from '@/lib/dates';
import { describeEntry } from '../labels';

const RECENT_COUNT = 5;

/**
 * The Overview's "Recent activity" widget (ADM-02): the latest changes, linking to the full log.
 * A client component so times show in the reader's own time zone.
 */
export function RecentActivity() {
  const logs = useAuditLogs({
    actor: '',
    action: '',
    entityType: '',
    from: '',
    to: '',
    page: 1,
    pageSize: RECENT_COUNT,
  });

  return (
    <section
      aria-labelledby="recent-activity-heading"
      className={cn(CARD, 'flex flex-col gap-md p-lg')}
    >
      <div className="flex items-baseline justify-between gap-md">
        <h2
          id="recent-activity-heading"
          className="flex items-center gap-sm type-h3 text-primary"
        >
          <Activity
            aria-hidden
            strokeWidth={1.5}
            className="size-5 text-muted"
          />
          Recent activity
        </h2>
        <Link
          href="/dashboard/audit"
          className={cn(TEXT_LINK, 'type-small shrink-0')}
        >
          View all activity
        </Link>
      </div>

      {logs.isPending && (
        <div className="flex flex-col gap-sm">
          <span className="sr-only" role="status">
            Loading recent activity…
          </span>
          <Skeleton className="h-6 w-full" />
          <Skeleton className="h-6 w-full" />
          <Skeleton className="h-6 w-full" />
        </div>
      )}

      {logs.isError && (
        <Alert variant="error">
          We could not load recent activity. Try again in a moment.
        </Alert>
      )}

      {logs.data && logs.data.items.length === 0 && (
        <EmptyList icon={History} isInset>
          No activity recorded yet.
        </EmptyList>
      )}

      {logs.data && logs.data.items.length > 0 && (
        <ul className="flex flex-col divide-y divide-border">
          {logs.data.items.map((entry) => (
            <li
              key={entry.id}
              className="flex flex-col gap-xs py-sm first:pt-0 last:pb-0 sm:flex-row sm:justify-between sm:gap-md"
            >
              <span className="type-small text-primary">
                <span className="font-medium">{entry.actor.name}</span>
                {' · '}
                {describeEntry(entry)}
              </span>
              <time
                dateTime={entry.createdAt}
                className="type-caption whitespace-nowrap text-muted"
              >
                {formatWhen(entry.createdAt)}
              </time>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
