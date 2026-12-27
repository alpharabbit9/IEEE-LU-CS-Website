'use client';

import { Handshake, Plus } from 'lucide-react';
import { useState } from 'react';
import { EmptyList } from '@/components/shared/empty-list';
import { PageHeader } from '@/components/shared/page-header';
import { Pagination } from '@/components/shared/pagination';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { TextLink } from '@/components/ui/text-link';
import { ToastProvider } from '@/components/ui/toast';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { partnerErrorMessage } from '../error-messages';
import {
  type PartnerChange,
  PARTNERS_PAGE_SIZE,
  useChangePartner,
  usePartners,
} from '../hooks/use-partners';
import { GROUPS } from '../partner-text';
import type { PartnerFilters, PartnerGroup } from '../types';
import { PartnerDialog } from './partner-dialog';
import { PartnersTable } from './partners-table';
import { PartnersToolbar } from './partners-toolbar';

const NO_FILTERS: PartnerFilters = {
  search: '',
  type: '',
  status: '',
  sort: 'order',
};

/** `/dashboard/sponsors` and `/dashboard/collaborations` (SPO-01, SPO-04, ADM-03). */
export function PartnersView({ group }: { group: PartnerGroup }) {
  const { title, one, many } = GROUPS[group];
  const [filters, setFilters] = useState(NO_FILTERS);
  const [page, setPage] = useState(1);
  const [message, setMessage] = useState('');
  const [error, setError] = useState<string | null>(null);
  const search = useDebouncedValue(filters.search);
  const partners = usePartners(group, { ...filters, search }, page);
  const change = useChangePartner();

  const onChange = async (request: PartnerChange, done: string) => {
    setError(null);
    setMessage('');
    try {
      await change.mutateAsync(request);
      setMessage(done);
    } catch (caught) {
      setError(partnerErrorMessage(caught));
    }
  };

  const filtered = Boolean(filters.search || filters.type || filters.status);
  const { data } = partners;
  // Removing the last row of the last page leaves that page empty.
  const lastPage = Math.max(
    1,
    Math.ceil((data?.total ?? 0) / PARTNERS_PAGE_SIZE),
  );
  if (data && !partners.isPlaceholderData && page > lastPage) setPage(lastPage);

  return (
    <ToastProvider>
      <div className="flex flex-col gap-lg">
        <PageHeader
          title={title}
          action={
            <PartnerDialog
              group={group}
              trigger={
                <Button className="shrink-0">
                  <Plus aria-hidden strokeWidth={1.5} className="size-5" />
                  Add a {one}
                </Button>
              }
            />
          }
        >
          Everything on the public{' '}
          <TextLink href={`/${group}`}>{title} page</TextLink>.
        </PageHeader>

        <PartnersToolbar
          group={group}
          filters={filters}
          onChange={(next) => {
            setFilters((current) => ({ ...current, ...next }));
            setPage(1);
          }}
        />

        <p role="status" className="sr-only">
          {message}
        </p>
        {error && <Alert variant="error">{error}</Alert>}

        {partners.isPending && (
          <div className="flex flex-col gap-sm">
            <span className="sr-only" role="status">
              Loading {many}…
            </span>
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-16 w-full" />
          </div>
        )}
        {partners.isError && (
          <Alert variant="error">
            We could not load the {many}. Try again in a moment.
          </Alert>
        )}
        {data?.total === 0 && (
          <EmptyList icon={Handshake}>
            {filtered ? `No ${many} match these filters.` : `No ${many} yet.`}
          </EmptyList>
        )}
        {data && data.items.length > 0 && (
          <>
            <PartnersTable
              group={group}
              partners={data.items}
              canMove={filters.sort === 'order' && !filters.search}
              busy={change.isPending}
              onChange={onChange}
            />
            <Pagination
              page={data.page}
              pageSize={PARTNERS_PAGE_SIZE}
              total={data.total}
              noun={many}
              onPageChange={setPage}
            />
          </>
        )}
      </div>
    </ToastProvider>
  );
}
