'use client';

import { History } from 'lucide-react';
import { useState } from 'react';
import { Pagination } from '@/components/shared/pagination';
import { Alert } from '@/components/ui/alert';
import { Skeleton } from '@/components/ui/skeleton';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import {
  AUDIT_PAGE_SIZE,
  isRangeReversed,
  useAuditLogs,
} from '../hooks/use-audit-logs';
import type { AuditEntry, AuditFilters as Filters } from '../types';
import { AuditEntryPanel } from './audit-entry-panel';
import { AuditFilters } from './audit-filters';
import { AuditTable } from './audit-table';

const NO_FILTERS: Filters = {
  actor: '',
  action: '',
  entityType: '',
  from: '',
  to: '',
};

export const AUDIT_MESSAGES = {
  loadFailed: 'We could not load the activity log. Try again in a moment.',
  reversedRange: 'The “From” date must be on or before the “To” date.',
  emptyFiltered: 'No activity matches these filters.',
  empty: 'No activity has been recorded yet.',
} as const;

/** `/dashboard/audit` (plan.md Phase 07, ADM-06): read-only, newest first. */
export function AuditLogView() {
  const [filters, setFilters] = useState(NO_FILTERS);
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState<AuditEntry | null>(null);
  // One request when typing pauses, not one per keystroke.
  const actor = useDebouncedValue(filters.actor);
  const reversed = isRangeReversed(filters);
  const logs = useAuditLogs(
    { ...filters, actor, page, pageSize: AUDIT_PAGE_SIZE },
    !reversed,
  );

  const change = (next: Partial<Filters>) => {
    setFilters((current) => ({ ...current, ...next }));
    setPage(1);
  };
  const filtered = Object.values(filters).some(Boolean);

  return (
    <div className="flex flex-col gap-lg">
      <div className="flex flex-col gap-xs">
        <h1 className="type-h1 text-primary">Activity log</h1>
        <p className="type-body text-secondary">
          Every change admins have made, newest first. Select a change to see
          what was different.
        </p>
      </div>

      <AuditFilters
        filters={filters}
        onChange={change}
        onClear={() => change(NO_FILTERS)}
      />

      {reversed ? (
        <Alert variant="error">{AUDIT_MESSAGES.reversedRange}</Alert>
      ) : (
        <>
          {logs.isPending && (
            <div className="flex flex-col gap-sm">
              <span className="sr-only" role="status">
                Loading activity…
              </span>
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
            </div>
          )}

          {logs.isError && (
            <Alert variant="error">{AUDIT_MESSAGES.loadFailed}</Alert>
          )}

          {logs.data && logs.data.total === 0 && (
            <div className="flex flex-col items-center gap-sm rounded-md border border-border bg-surface-card px-lg py-3xl text-center shadow-sm">
              <History
                aria-hidden
                strokeWidth={1.5}
                className="size-8 text-muted"
              />
              <p className="type-body text-muted">
                {filtered ? AUDIT_MESSAGES.emptyFiltered : AUDIT_MESSAGES.empty}
              </p>
            </div>
          )}

          {logs.data && logs.data.total > 0 && (
            <>
              <AuditTable entries={logs.data.items} onOpen={setOpen} />
              <Pagination
                page={logs.data.page}
                pageSize={AUDIT_PAGE_SIZE}
                total={logs.data.total}
                noun="changes"
                onPageChange={setPage}
              />
            </>
          )}
        </>
      )}

      <AuditEntryPanel entry={open} onClose={() => setOpen(null)} />
    </div>
  );
}
