'use client';

import { Award, UsersRound } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { EmptyList } from '@/components/shared/empty-list';
import { PageHeader } from '@/components/shared/page-header';
import { Pagination } from '@/components/shared/pagination';
import { Alert } from '@/components/ui/alert';
import { Button, buttonClassName } from '@/components/ui/button';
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
import { formatDay } from '@/lib/dates';
import { cn } from '@/lib/utils';
import {
  type CertificateQuery,
  useCertifiableEvents,
  useCertificates,
} from '../../hooks/use-certificates';
import {
  type CertificateRow,
  type CertificateType,
  TYPE_LABELS,
} from '../../types';
import { CertificateStatusBadge } from '../certificate-status-badge';
import { CertificatePanel } from './certificate-panel';
import { IssueDialog } from './issue-dialog';

const START: CertificateQuery = {
  search: '',
  type: '',
  status: '',
  eventId: '',
  page: 1,
  pageSize: 20,
};

/** `/dashboard/certificates` (CER-01, CER-07). */
export function CertificatesView({ canRevoke }: { canRevoke: boolean }) {
  const [filters, setFilters] = useState(START);
  const [openId, setOpenId] = useState<string | null>(null);
  const search = useDebouncedValue(filters.search);
  const { data, isPending, isError } = useCertificates({ ...filters, search });
  const events = useCertifiableEvents();
  const change = (next: Partial<CertificateQuery>) =>
    setFilters((current) => ({ ...current, page: 1, ...next }));
  const filtered = search || filters.type || filters.status || filters.eventId;

  return (
    <ToastProvider>
      <div className="flex flex-col gap-lg">
        <PageHeader
          title="Certificates"
          action={
            <>
              {' '}
              <IssueDialog
                trigger={<Button variant="secondary">Issue one</Button>}
                onIssued={setOpenId}
              />
              <Link
                href="/dashboard/certificates/issue"
                className={buttonClassName()}
              >
                <UsersRound aria-hidden strokeWidth={1.5} className="size-5" />
                Issue for an event
              </Link>
            </>
          }
        >
          Everyone can check one by its code. Select a title to see it, download
          it or revoke it.
        </PageHeader>

        <div
          role="search"
          aria-label="Filter certificates"
          className={cn(CARD, 'grid gap-md p-md sm:grid-cols-2 lg:grid-cols-4')}
        >
          <div className="flex min-w-0 flex-col gap-xs">
            <Label htmlFor="certificates-search">Name, title or code</Label>
            <Input
              id="certificates-search"
              type="search"
              autoComplete="off"
              maxLength={100}
              value={filters.search}
              onChange={(event) => change({ search: event.target.value })}
            />
          </div>
          <div className="flex min-w-0 flex-col gap-xs">
            <Label htmlFor="certificates-event">Event</Label>
            <NativeSelect
              id="certificates-event"
              value={filters.eventId}
              onChange={(event) => change({ eventId: event.target.value })}
            >
              <option value="">All events</option>
              {events.data?.map(({ id, title }) => (
                <option key={id} value={id}>
                  {title}
                </option>
              ))}
            </NativeSelect>
          </div>
          <div className="flex min-w-0 flex-col gap-xs">
            <Label htmlFor="certificates-type">Type</Label>
            <NativeSelect
              id="certificates-type"
              value={filters.type}
              onChange={(event) =>
                change({ type: event.target.value as CertificateType | '' })
              }
            >
              <option value="">All types</option>
              {Object.entries(TYPE_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </NativeSelect>
          </div>
          <div className="flex min-w-0 flex-col gap-xs">
            <Label htmlFor="certificates-status">Status</Label>
            <NativeSelect
              id="certificates-status"
              value={filters.status}
              onChange={(event) =>
                change({
                  status: event.target.value as CertificateQuery['status'],
                })
              }
            >
              <option value="">Valid and revoked</option>
              <option value="VALID">Valid</option>
              <option value="REVOKED">Revoked</option>
            </NativeSelect>
          </div>
        </div>

        {isPending && (
          <div className="flex flex-col gap-sm">
            <span className="sr-only" role="status">
              Loading certificates…
            </span>
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        )}
        {isError && (
          <Alert variant="error">
            We could not load the certificates. Try again in a moment.
          </Alert>
        )}
        {data?.total === 0 && (
          <EmptyList icon={Award}>
            {filtered
              ? 'No certificates match these filters.'
              : 'No certificates yet. Issue the first ones for an event.'}
          </EmptyList>
        )}
        {data && data.items.length > 0 && (
          <>
            <CertificateTable items={data.items} onOpen={setOpenId} />
            <Pagination
              page={data.page}
              pageSize={data.pageSize}
              total={data.total}
              noun="certificates"
              onPageChange={(page) => change({ page })}
            />
          </>
        )}
        <CertificatePanel
          id={openId}
          canRevoke={canRevoke}
          onClose={() => setOpenId(null)}
        />
      </div>
    </ToastProvider>
  );
}

function CertificateTable({
  items,
  onOpen,
}: {
  items: CertificateRow[];
  onOpen: (id: string) => void;
}) {
  return (
    <Table label="Certificates">
      <TableHead>
        <TableRow>
          <TableHeaderCell>Person</TableHeaderCell>
          <TableHeaderCell>Certificate</TableHeaderCell>
          <TableHeaderCell>For</TableHeaderCell>
          <TableHeaderCell>Status</TableHeaderCell>
          <TableHeaderCell>Issued</TableHeaderCell>
        </TableRow>
      </TableHead>
      <TableBody>
        {items.map((row) => (
          <TableRow key={row.id}>
            <TableCell>{row.recipient}</TableCell>
            <TableCell>
              <button
                type="button"
                onClick={() => onOpen(row.id)}
                className="text-left font-medium text-primary underline decoration-primary-500 underline-offset-4 hover:decoration-2"
              >
                {row.title}
                <span className="sr-only">, {row.recipient}</span>
              </button>
            </TableCell>
            <TableCell>{row.event}</TableCell>
            <TableCell>
              <CertificateStatusBadge isRevoked={row.isRevoked} />
            </TableCell>
            <TableCell className="whitespace-nowrap text-muted">
              {formatDay(row.issueDate)}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
