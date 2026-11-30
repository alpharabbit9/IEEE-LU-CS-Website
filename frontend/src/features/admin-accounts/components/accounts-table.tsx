'use client';

import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from '@/components/ui/table';
import { useContentDomains } from '../hooks/use-admin-accounts';
import { adminRolesOf, roleLabel } from '../roles';
import type { AdminAccount } from '../types';
import { ManageAccessDialog } from './manage-access-dialog';

interface AccountsTableProps {
  accounts: readonly AdminAccount[];
  /** Member id of the signed-in Super Admin. */
  selfId: string;
}

/** Every account shows its admin roles, or "Member" when it holds none (ADR 0008 §1). */
export function AccountsTable({ accounts, selfId }: AccountsTableProps) {
  const domains = useContentDomains();
  const sectionName = (code: string) =>
    domains.data?.find((domain) => domain.code === code)?.name ?? code;

  return (
    <Table label="Accounts">
      <TableHead>
        <TableRow>
          <TableHeaderCell>Name</TableHeaderCell>
          <TableHeaderCell>Role</TableHeaderCell>
          <TableHeaderCell>Sections</TableHeaderCell>
          <TableHeaderCell>
            <span className="sr-only">Actions</span>
          </TableHeaderCell>
        </TableRow>
      </TableHead>
      <TableBody>
        {accounts.map((account) => {
          const adminRoles = adminRolesOf(account.roles);
          const isSelf = account.id === selfId;
          return (
            <TableRow key={account.id}>
              <TableCell>
                <div className="flex flex-col">
                  <span className="font-medium">
                    {account.fullName}
                    {isSelf && <span className="text-muted"> (you)</span>}
                  </span>
                  <span className="break-all text-muted">
                    {account.email ?? '—'}
                  </span>
                </div>
              </TableCell>
              <TableCell>
                <div className="flex flex-wrap gap-xs">
                  {adminRoles.length === 0 ? (
                    <Badge>Member</Badge>
                  ) : (
                    adminRoles.map((role) => (
                      <Badge key={role} variant="accent">
                        {roleLabel(role)}
                      </Badge>
                    ))
                  )}
                </div>
              </TableCell>
              <TableCell className="text-secondary">
                {account.scopes.length === 0
                  ? '—'
                  : account.scopes.map(sectionName).join(', ')}
              </TableCell>
              <TableCell className="text-right">
                <ManageAccessDialog account={account} isSelf={isSelf} />
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}
