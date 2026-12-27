'use client';

import { History, Plus } from 'lucide-react';
import { useState } from 'react';
import { ConfirmDialog } from '@/components/shared/confirm-dialog';
import { EmptyList } from '@/components/shared/empty-list';
import { PageHeader } from '@/components/shared/page-header';
import { Pagination } from '@/components/shared/pagination';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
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
import { TextLink } from '@/components/ui/text-link';
import { ToastProvider, useNotify } from '@/components/ui/toast';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { formatDay } from '@/lib/dates';
import { cn } from '@/lib/utils';
import { historyErrorMessage } from '../../error-messages';
import {
  type EntriesQuery,
  useChangeHistory,
  useEntries,
} from '../../hooks/use-history';
import { LINK_KINDS } from '../../links';
import type { AdminEntry } from '../../types';
import { EntryDialog } from './entry-dialog';

/** `/dashboard/history` (HIS-04, ADM-03). */
export function HistoryView() {
  return (
    <ToastProvider>
      <Entries />
    </ToastProvider>
  );
}

function Entries() {
  const [query, setQuery] = useState<EntriesQuery>({
    search: '',
    sort: 'newest',
    removed: false,
    page: 1,
  });
  const search = useDebouncedValue(query.search);
  const { data, isPending, isError } = useEntries({ ...query, search });
  const change = (next: Partial<EntriesQuery>) =>
    setQuery((current) => ({ ...current, page: 1, ...next }));

  return (
    <div className="flex flex-col gap-lg">
      <PageHeader
        title="History"
        action={
          <EntryDialog
            trigger={
              <Button>
                <Plus aria-hidden strokeWidth={1.5} className="size-5" />
                Add an entry
              </Button>
            }
          />
        }
      >
        The moments on the public <TextLink href="/history">timeline</TextLink>.
      </PageHeader>
      <div
        role="search"
        aria-label="Filter entries"
        className={cn(CARD, 'grid gap-md p-md sm:grid-cols-3')}
      >
        <div className="flex flex-col gap-xs">
          <Label htmlFor="history-search">Words or year</Label>
          <Input
            id="history-search"
            type="search"
            autoComplete="off"
            maxLength={100}
            value={query.search}
            onChange={({ target }) => change({ search: target.value })}
          />
        </div>
        <div className="flex flex-col gap-xs">
          <Label htmlFor="history-sort">Order</Label>
          <NativeSelect
            id="history-sort"
            value={query.sort}
            onChange={({ target }) =>
              change({ sort: target.value as EntriesQuery['sort'] })
            }
          >
            <option value="newest">Latest first</option>
            <option value="oldest">Earliest first</option>
          </NativeSelect>
        </div>
        <div className="flex flex-col gap-xs">
          <Label htmlFor="history-view">Show</Label>
          <NativeSelect
            id="history-view"
            value={query.removed ? 'removed' : 'current'}
            onChange={({ target }) =>
              change({ removed: target.value === 'removed' })
            }
          >
            <option value="current">On the timeline</option>
            <option value="removed">Removed entries</option>
          </NativeSelect>
        </div>
      </div>
      {isPending && (
        <div className="flex flex-col gap-sm">
          <span className="sr-only" role="status">
            Loading entries…
          </span>
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-16 w-full" />
        </div>
      )}
      {isError && (
        <Alert variant="error">
          We could not load the entries. Try again in a moment.
        </Alert>
      )}
      {data?.total === 0 && (
        <EmptyList icon={History}>
          {search || query.removed
            ? 'No entries match these filters.'
            : 'No entries yet. Start with the day the chapter was founded.'}
        </EmptyList>
      )}
      {data && data.items.length > 0 && (
        <>
          <EntriesTable entries={data.items} />
          <Pagination
            page={data.page}
            pageSize={data.pageSize}
            total={data.total}
            noun="entries"
            onPageChange={(page) => change({ page })}
          />
        </>
      )}
    </div>
  );
}

function EntriesTable({ entries }: { entries: AdminEntry[] }) {
  return (
    <Table label="Entries">
      <TableHead>
        <TableRow>
          <TableHeaderCell>Date</TableHeaderCell>
          <TableHeaderCell>Entry</TableHeaderCell>
          <TableHeaderCell>Linked records</TableHeaderCell>
          <TableHeaderCell>Actions</TableHeaderCell>
        </TableRow>
      </TableHead>
      <TableBody>
        {entries.map((entry) => (
          <TableRow key={entry.id}>
            <TableCell className="whitespace-nowrap tabular-nums">
              {formatDay(entry.entryDate)}
            </TableCell>
            <TableCell className="min-w-48">{entry.title}</TableCell>
            <TableCell>
              {entry.links.length === 0
                ? '–'
                : entry.links.map(({ kind, title, isPublic }) => (
                    <span key={kind} className="flex items-center gap-sm">
                      <span className="sr-only">{LINK_KINDS[kind].label}:</span>
                      {title}
                      {!isPublic && <Badge variant="warning">Not public</Badge>}
                    </span>
                  ))}
            </TableCell>
            <TableCell>
              {entry.deletedAt ? (
                <RestoreEntry entry={entry} />
              ) : (
                <div className="flex gap-xs">
                  <EntryDialog
                    entry={entry}
                    trigger={
                      <Button
                        variant="ghost"
                        aria-label={`Edit ${entry.title}`}
                      >
                        Edit
                      </Button>
                    }
                  />
                  <RemoveEntry entry={entry} />
                </div>
              )}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

function RemoveEntry({ entry }: { entry: AdminEntry }) {
  const change = useChangeHistory();
  const notify = useNotify();
  return (
    <ConfirmDialog
      trigger={
        <Button variant="ghost" aria-label={`Remove ${entry.title}`}>
          Remove
        </Button>
      }
      title="Take this off the timeline?"
      text={`“${entry.title}” can be restored later. The records it links to stay as they are.`}
      confirm="Remove entry"
      destructive
      errorMessage={historyErrorMessage}
      onConfirm={async () => {
        await change.mutateAsync({ kind: 'remove', id: entry.id });
        notify('Entry removed', entry.title);
      }}
    />
  );
}

function RestoreEntry({ entry }: { entry: AdminEntry }) {
  const change = useChangeHistory();
  const notify = useNotify();
  const [error, setError] = useState<string | null>(null);
  return (
    <div className="flex flex-col items-start gap-xs">
      <Button
        variant="secondary"
        loading={change.isPending}
        aria-label={`Restore ${entry.title}`}
        onClick={async () => {
          setError(null);
          try {
            await change.mutateAsync({ kind: 'restore', id: entry.id });
            notify('Entry restored', entry.title);
          } catch (caught) {
            setError(historyErrorMessage(caught));
          }
        }}
      >
        Restore
      </Button>
      <span role="alert" className="type-small text-danger-500 empty:hidden">
        {error}
      </span>
    </div>
  );
}
