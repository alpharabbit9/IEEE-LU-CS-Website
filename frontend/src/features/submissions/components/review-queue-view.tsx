'use client';

import { FileCheck2, Trophy } from 'lucide-react';
import { useState } from 'react';
import { EmptyList } from '@/components/shared/empty-list';
import { PageHeader } from '@/components/shared/page-header';
import { Pagination } from '@/components/shared/pagination';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { CARD } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from '@/components/ui/table';
import { ToastProvider } from '@/components/ui/toast';
import { RecordAchievementDialog } from '@/features/achievements/components/record-achievement-dialog';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { formatWhen } from '@/lib/dates';
import { cn } from '@/lib/utils';
import { type QueueQuery, useReviewQueue } from '../hooks/use-review-queue';
import {
  CONTENT_LABELS,
  type ContentType,
  STATUS_LABELS,
  type SubmissionRow,
  type SubmissionStatus,
} from '../types';
import { ReviewPanel } from './review-panel';
import { SubmissionStatusBadge } from './submission-status-badge';

const START: QueueQuery = {
  search: '',
  type: '',
  status: '',
  page: 1,
  pageSize: 20,
};

/** `/dashboard/submissions` (SUB-07): one queue for every content type, longest waiting first. */
export function ReviewQueueView({ canRecord }: { canRecord: boolean }) {
  const [filters, setFilters] = useState(START);
  const [openId, setOpenId] = useState<string | null>(null);
  const search = useDebouncedValue(filters.search);
  const { data, isPending, isError } = useReviewQueue({ ...filters, search });
  const change = (next: Partial<QueueQuery>) =>
    setFilters((current) => ({ ...current, page: 1, ...next }));
  const types = Object.entries(CONTENT_LABELS);

  return (
    <ToastProvider>
      <div className="flex flex-col gap-lg">
        <PageHeader
          title="Submissions"
          action={
            canRecord && (
              <RecordAchievementDialog
                trigger={
                  <Button variant="secondary">
                    <Trophy aria-hidden strokeWidth={1.5} className="size-5" />
                    Record an achievement
                  </Button>
                }
              />
            )
          }
        >
          What members sent in for the website. Select a title to read it and
          decide.
        </PageHeader>

        <div
          role="search"
          aria-label="Filter submissions"
          className={cn(CARD, 'grid gap-md p-md sm:grid-cols-3')}
        >
          <div className="flex flex-col gap-xs">
            <Label htmlFor="submissions-search">Title or author</Label>
            <Input
              id="submissions-search"
              type="search"
              autoComplete="off"
              maxLength={100}
              value={filters.search}
              onChange={(event) => change({ search: event.target.value })}
            />
          </div>
          <div className="flex flex-col gap-xs">
            <Label htmlFor="submissions-status">Status</Label>
            <NativeSelect
              id="submissions-status"
              value={filters.status}
              onChange={(event) =>
                change({
                  status: event.target.value as SubmissionStatus | '',
                })
              }
            >
              <option value="">Waiting for a decision</option>
              {Object.entries(STATUS_LABELS)
                .filter(([value]) => value !== 'DRAFT')
                .map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
            </NativeSelect>
          </div>
          <div className="flex flex-col gap-xs">
            <Label htmlFor="submissions-type">Kind</Label>
            <NativeSelect
              id="submissions-type"
              value={filters.type}
              onChange={(event) =>
                change({ type: event.target.value as ContentType | '' })
              }
            >
              <option value="">Everything</option>
              {types.map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </NativeSelect>
          </div>
        </div>

        {isPending && (
          <div className="flex flex-col gap-sm">
            <span className="sr-only" role="status">
              Loading submissions…
            </span>
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        )}
        {isError && (
          <Alert variant="error">
            We could not load the submissions. Try again in a moment.
          </Alert>
        )}
        {data?.total === 0 && (
          <EmptyList icon={FileCheck2}>
            {search || filters.status || filters.type
              ? 'No submissions match these filters.'
              : 'Nothing is waiting for a decision.'}
          </EmptyList>
        )}
        {data && data.items.length > 0 && (
          <>
            <QueueTable items={data.items} onOpen={setOpenId} />
            <Pagination
              page={data.page}
              pageSize={data.pageSize}
              total={data.total}
              noun="submissions"
              onPageChange={(page) => change({ page })}
            />
          </>
        )}
        <ReviewPanel id={openId} onClose={() => setOpenId(null)} />
      </div>
    </ToastProvider>
  );
}

function QueueTable({
  items,
  onOpen,
}: {
  items: SubmissionRow[];
  onOpen: (id: string) => void;
}) {
  return (
    <Table label="Submissions">
      <TableHead>
        <TableRow>
          <TableHeaderCell>Title</TableHeaderCell>
          <TableHeaderCell>Author</TableHeaderCell>
          <TableHeaderCell>Kind</TableHeaderCell>
          <TableHeaderCell>Status</TableHeaderCell>
          <TableHeaderCell>Submitted</TableHeaderCell>
        </TableRow>
      </TableHead>
      <TableBody>
        {items.map((row) => (
          <TableRow key={row.id}>
            <TableCell>
              <button
                type="button"
                onClick={() => onOpen(row.id)}
                className="text-left font-medium text-primary underline decoration-primary-500 underline-offset-4 hover:decoration-2"
              >
                {row.title}
              </button>
            </TableCell>
            <TableCell>{row.author.name}</TableCell>
            <TableCell>{CONTENT_LABELS[row.contentType]}</TableCell>
            <TableCell>
              <SubmissionStatusBadge status={row.status} />
            </TableCell>
            <TableCell className="whitespace-nowrap text-muted">
              {row.submittedAt ? formatWhen(row.submittedAt) : 'Not submitted'}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
