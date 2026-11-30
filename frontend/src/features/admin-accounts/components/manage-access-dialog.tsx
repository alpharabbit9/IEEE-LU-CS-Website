'use client';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { adminRolesOf, roleLabel } from '../roles';
import type { AdminAccount } from '../types';
import { AddRoleForm, SectionsForm } from './access-forms';
import { RemoveRoleDialog } from './remove-role-dialog';

interface ManageAccessDialogProps {
  account: AdminAccount;
  /** The row is the signed-in Super Admin's own account. */
  isSelf: boolean;
}

/**
 * Everything a Super Admin can change about one account's access: remove a role (with a
 * confirmation), add a role, and edit a Department Admin's sections. Each action is one API call
 * and takes effect on the account's next request (ADR 0005 §9).
 */
export function ManageAccessDialog({
  account,
  isSelf,
}: ManageAccessDialogProps) {
  const held = adminRolesOf(account.roles);

  return (
    <Dialog>
      <DialogTrigger
        render={
          <Button variant="secondary" className="px-sm py-xs type-small" />
        }
        aria-label={`Manage access for ${account.fullName}`}
      >
        Manage
      </DialogTrigger>
      <DialogContent>
        <DialogTitle>Access for {account.fullName}</DialogTitle>
        <DialogDescription>
          {account.email ?? 'No email address on file.'}
        </DialogDescription>

        <section
          aria-labelledby={`roles-${account.id}`}
          className="flex flex-col gap-sm"
        >
          <h3 id={`roles-${account.id}`} className="type-h4 text-primary">
            Current roles
          </h3>
          {held.length === 0 ? (
            <p className="type-body text-muted">Member — no admin role.</p>
          ) : (
            <ul className="flex flex-col gap-sm">
              {held.map((role) => (
                <li
                  key={role}
                  className="flex items-center justify-between gap-md rounded-sm border border-border px-md py-sm"
                >
                  <span className="type-body text-primary">
                    {roleLabel(role)}
                  </span>
                  <RemoveRoleDialog
                    account={account}
                    role={role}
                    isSelf={isSelf}
                  />
                </li>
              ))}
            </ul>
          )}
        </section>

        {held.includes('DEPARTMENT_ADMIN') && (
          <SectionsForm account={account} />
        )}
        <AddRoleForm account={account} />
      </DialogContent>
    </Dialog>
  );
}
