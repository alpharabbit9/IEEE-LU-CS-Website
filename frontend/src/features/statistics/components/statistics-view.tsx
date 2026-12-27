'use client';

import { PageHeader } from '@/components/shared/page-header';
import { Alert } from '@/components/ui/alert';
import { Skeleton } from '@/components/ui/skeleton';
import { TextLink } from '@/components/ui/text-link';
import { ToastProvider } from '@/components/ui/toast';
import { useStatistics } from '../hooks/use-statistics';
import { StatisticsForm } from './statistics-form';

/** `/dashboard/settings/statistics` (ADM-07). Shaping only: the API decides. */
export function StatisticsView() {
  const { data, isPending, isError } = useStatistics();
  return (
    <ToastProvider>
      <div className="flex flex-col gap-lg">
        <PageHeader title="Impact numbers">
          Shown on the <TextLink href="/">Home page</TextLink> and on{' '}
          <TextLink href="/about">About</TextLink>. The numbers are counted from
          the records: active members, and what is published.
        </PageHeader>
        {isPending && (
          <div>
            <span className="sr-only" role="status">
              Loading the numbers…
            </span>
            <Skeleton className="h-96 w-full" />
          </div>
        )}
        {isError && (
          <Alert variant="error">
            We could not load the numbers. Try again in a moment.
          </Alert>
        )}
        {data && <StatisticsForm statistics={data} />}
      </div>
    </ToastProvider>
  );
}
