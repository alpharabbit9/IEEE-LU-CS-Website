'use client';

import { History } from 'lucide-react';
import Link from 'next/link';
import { Alert } from '@/components/ui/alert';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuditLogs } from '../hooks/use-audit-logs';
import { describeEntry, formatWhen } from '../labels';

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
      className="flex flex-col gap-md rounded-md border border-border bg-surface-card p-lg shadow-sm"
    >
      <div className="flex items-baseline justify-between gap-md">
        <h2 id="recent-activity-heading" className="type-h3 text-primary">
          Recent activity
        </h2>
        <Link
          href="/dashboard/audit"
          className="type-small text-primary underline underline-offset-4"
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
        <div className="flex flex-col items-center gap-sm py-lg text-center">
          <History
            aria-hidden
            strokeWidth={1.5}
            className="size-8 text-muted"
          />
          <p className="type-body text-muted">No activity recorded yet.</p>
        </div>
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
