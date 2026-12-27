'use client';

import { ClipboardList } from 'lucide-react';
import { useState } from 'react';
import { EmptyList } from '@/components/shared/empty-list';
import { PageHeader } from '@/components/shared/page-header';
import { Pagination } from '@/components/shared/pagination';
import { Alert } from '@/components/ui/alert';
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
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { formatWhen } from '@/lib/dates';
import { cn } from '@/lib/utils';
import {
  type ApplicationQuery,
  useApplications,
} from '../hooks/use-applications';
import { type ApplicationSummary, STATUS_LABELS } from '../types';
import { ApplicationPanel } from './application-panel';
import { ApplicationStatusBadge } from './application-status-badge';

const START: ApplicationQuery = {
  search: '',
  status: 'OPEN',
  sort: 'oldest',
  page: 1,
  pageSize: 20,
};

/** `/dashboard/applications` (APP-02..05): opens on what still waits for a decision, oldest first. */
export function ApplicationsView({ canReview }: { canReview: boolean }) {
  const [filters, setFilters] = useState(START);
  const [openId, setOpenId] = useState<string | null>(null);
  const search = useDebouncedValue(filters.search);
  const { data, isPending, isError } = useApplications({ ...filters, search });
  const change = (next: Partial<ApplicationQuery>) =>
    setFilters((current) => ({ ...current, page: 1, ...next }));

  return (
    <div className="flex flex-col gap-lg">
      <PageHeader title="Applications">
        Everyone who applied to join. Select a name to read the application
        {canReview ? ' and decide.' : '.'}
      </PageHeader>

      <div
        role="search"
        aria-label="Filter applications"
        className={cn(CARD, 'grid gap-md p-md sm:grid-cols-3')}
      >
        <div className="flex flex-col gap-xs">
          <Label htmlFor="applications-search">Name, email or student ID</Label>
          <Input
            id="applications-search"
            type="search"
            autoComplete="off"
            maxLength={100}
            value={filters.search}
            onChange={(event) => change({ search: event.target.value })}
          />
        </div>
        <div className="flex flex-col gap-xs">
          <Label htmlFor="applications-status">Status</Label>
          <NativeSelect
            id="applications-status"
            value={filters.status}
            onChange={(event) =>
              change({
                status: event.target.value as ApplicationQuery['status'],
              })
            }
          >
            <option value="OPEN">Waiting for a decision</option>
            <option value="">All</option>
            {Object.entries(STATUS_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </NativeSelect>
        </div>
        <div className="flex flex-col gap-xs">
          <Label htmlFor="applications-sort">Order</Label>
          <NativeSelect
            id="applications-sort"
            value={filters.sort}
            onChange={(event) =>
              change({ sort: event.target.value as ApplicationQuery['sort'] })
            }
          >
            <option value="oldest">Oldest first</option>
            <option value="newest">Newest first</option>
          </NativeSelect>
        </div>
      </div>

      {isPending && (
        <div className="flex flex-col gap-sm">
          <span className="sr-only" role="status">
            Loading applications…
          </span>
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
        </div>
      )}
      {isError && (
        <Alert variant="error">
          We could not load the applications. Try again in a moment.
        </Alert>
      )}
      {data?.total === 0 && (
        <EmptyList icon={ClipboardList}>
          {search || filters.status !== 'OPEN'
            ? 'No applications match these filters.'
            : 'No applications are waiting for a decision.'}
        </EmptyList>
      )}
      {data && data.items.length > 0 && (
        <>
          <ApplicationsTable items={data.items} onOpen={setOpenId} />
          <Pagination
            page={data.page}
            pageSize={data.pageSize}
            total={data.total}
            noun="applications"
            onPageChange={(page) => change({ page })}
          />
        </>
      )}
      <ToastProvider>
        <ApplicationPanel
          id={openId}
          canReview={canReview}
          onClose={() => setOpenId(null)}
        />
      </ToastProvider>
    </div>
  );
}

function ApplicationsTable({
  items,
  onOpen,
}: {
  items: ApplicationSummary[];
  onOpen: (id: string) => void;
}) {
  return (
    <Table label="Applications">
      <TableHead>
        <TableRow>
          <TableHeaderCell>Name</TableHeaderCell>
          <TableHeaderCell>Email</TableHeaderCell>
          <TableHeaderCell>Department, batch</TableHeaderCell>
          <TableHeaderCell>Applied</TableHeaderCell>
          <TableHeaderCell>Status</TableHeaderCell>
        </TableRow>
      </TableHead>
      <TableBody>
        {items.map((item) => (
          <TableRow key={item.id}>
            <TableCell>
              <button
                type="button"
                onClick={() => onOpen(item.id)}
                className="text-left font-medium text-primary underline decoration-primary-500 underline-offset-4 hover:decoration-2"
              >
                {item.name}
              </button>
            </TableCell>
            <TableCell>{item.email}</TableCell>
            <TableCell>
              {item.department}, {item.batch}
            </TableCell>
            <TableCell className="whitespace-nowrap text-secondary">
              <time dateTime={item.createdAt}>
                {formatWhen(item.createdAt)}
              </time>
            </TableCell>
            <TableCell>
              <ApplicationStatusBadge status={item.status} />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
