'use client';

import { Users } from 'lucide-react';
import { useState } from 'react';
import { Pagination } from '@/components/shared/pagination';
import { Alert } from '@/components/ui/alert';
import { Skeleton } from '@/components/ui/skeleton';
import { ToastProvider } from '@/components/ui/toast';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { ADMIN_MESSAGES } from '../error-messages';
import { PAGE_SIZE, useAdminAccounts } from '../hooks/use-admin-accounts';
import type { AccountListParams } from '../types';
import { AccountsTable } from './accounts-table';
import { AccountsToolbar } from './accounts-toolbar';
import { InviteAdminDialog } from './invite-admin-dialog';

const INITIAL: AccountListParams = {
  search: '',
  role: 'ALL',
  sort: 'newest',
  page: 1,
};

/**
 * `/dashboard/settings/admins` (plan.md Phase 06): every account with its role, search, filter,
 * sort and pagination (ADM-03), invitations and role changes. Shaping only: the API decides.
 */
export function AdminAccountsView({ selfId }: { selfId: string }) {
  const [params, setParams] = useState(INITIAL);
  // One request when typing pauses, not one per keystroke.
  const search = useDebouncedValue(params.search);
  const accounts = useAdminAccounts({ ...params, search });

  const update = (change: Partial<AccountListParams>) =>
    setParams((current) => ({ ...current, page: 1, ...change }));

  return (
    <ToastProvider>
      <div className="flex flex-col gap-lg">
        <div className="flex flex-col items-start justify-between gap-md sm:flex-row sm:items-end">
          <div className="flex flex-col gap-xs">
            <h1 className="type-h1 text-primary">Admin accounts</h1>
            <p className="type-body text-secondary">
              Give members an admin role, choose the sections a Department Admin
              manages, or invite someone new.
            </p>
          </div>
          <InviteAdminDialog />
        </div>

        <AccountsToolbar
          search={params.search}
          role={params.role}
          sort={params.sort}
          onSearchChange={(value) => update({ search: value })}
          onRoleChange={(value) => update({ role: value })}
          onSortChange={(value) => update({ sort: value })}
        />

        {accounts.isPending && (
          <div className="flex flex-col gap-sm">
            <span className="sr-only" role="status">
              Loading accounts…
            </span>
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        )}

        {accounts.isError && (
          <Alert variant="error">{ADMIN_MESSAGES.loadFailed}</Alert>
        )}

        {accounts.data && accounts.data.total === 0 && (
          <div className="flex flex-col items-center gap-sm rounded-md border border-border bg-surface-card px-lg py-3xl text-center shadow-sm">
            <Users
              aria-hidden
              strokeWidth={1.5}
              className="size-8 text-muted"
            />
            <p className="type-body text-muted">
              No accounts match these filters.
            </p>
          </div>
        )}

        {accounts.data && accounts.data.total > 0 && (
          <>
            <AccountsTable accounts={accounts.data.items} selfId={selfId} />
            <Pagination
              page={accounts.data.page}
              pageSize={PAGE_SIZE}
              total={accounts.data.total}
              noun="accounts"
              onPageChange={(page) =>
                setParams((current) => ({ ...current, page }))
              }
            />
          </>
        )}
      </div>
    </ToastProvider>
  );
}
