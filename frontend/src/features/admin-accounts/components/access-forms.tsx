'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { useNotify } from '@/components/ui/toast';
import { adminErrorMessage } from '../error-messages';
import { useAssignRole, useReplaceScopes } from '../hooks/use-admin-accounts';
import { ADMIN_ROLES, adminRolesOf, roleLabel, withArticle } from '../roles';
import {
  type AssignRoleValues,
  assignRoleSchema,
  roleRequest,
  type SectionsValues,
  sectionsSchema,
} from '../schemas';
import type { AdminAccount } from '../types';
import { RoleSelect } from './role-select';
import { SectionCheckboxes } from './section-checkboxes';

/** Gives the account one more admin role; offered only while a role remains to give. */
export function AddRoleForm({ account }: { account: AdminAccount }) {
  const held = adminRolesOf(account.roles);
  const available = ADMIN_ROLES.filter(({ code }) => !held.includes(code));
  const [formError, setFormError] = useState<string | null>(null);
  const assign = useAssignRole(account.id);
  const notify = useNotify();
  const firstAvailable = available[0]?.code ?? 'EXECUTIVE_ADMIN';
  const {
    register,
    handleSubmit,
    reset,
    control,
    formState: { errors, isSubmitting },
  } = useForm<AssignRoleValues>({
    resolver: zodResolver(assignRoleSchema),
    values: { roleCode: firstAvailable, scopes: [] },
  });
  const isDepartmentAdmin =
    useWatch({ control, name: 'roleCode' }) === 'DEPARTMENT_ADMIN';

  if (available.length === 0) return null;

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      await assign.mutateAsync(roleRequest(values));
      notify(
        'Role added',
        `${account.fullName} is now ${withArticle(roleLabel(values.roleCode))}.`,
      );
      reset();
    } catch (error) {
      setFormError(adminErrorMessage(error));
    }
  });

  return (
    <form
      noValidate
      onSubmit={onSubmit}
      aria-labelledby={`add-role-${account.id}`}
      className="flex flex-col gap-md border-t border-border pt-md"
    >
      <h3 id={`add-role-${account.id}`} className="type-h4 text-primary">
        Add a role
      </h3>
      {formError && <Alert variant="error">{formError}</Alert>}
      <RoleSelect
        id={`add-role-select-${account.id}`}
        exclude={held}
        error={errors.roleCode?.message}
        registration={register('roleCode')}
      />
      {isDepartmentAdmin && (
        <SectionCheckboxes
          idPrefix={`add-${account.id}`}
          registration={register('scopes')}
          error={errors.scopes?.message}
        />
      )}
      <div>
        <Button type="submit" loading={isSubmitting}>
          {isSubmitting ? 'Adding…' : 'Add role'}
        </Button>
      </div>
    </form>
  );
}

/** Replaces a Department Admin's sections; shown only while the account holds that role. */
export function SectionsForm({ account }: { account: AdminAccount }) {
  const [formError, setFormError] = useState<string | null>(null);
  const replace = useReplaceScopes(account.id);
  const notify = useNotify();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<SectionsValues>({
    resolver: zodResolver(sectionsSchema),
    // Follows the saved sections after every refetch.
    values: { scopes: account.scopes },
  });

  const onSubmit = handleSubmit(async ({ scopes }) => {
    setFormError(null);
    try {
      await replace.mutateAsync(scopes);
      notify('Sections saved', `${account.fullName}’s sections were updated.`);
    } catch (error) {
      setFormError(adminErrorMessage(error));
    }
  });

  return (
    <form
      noValidate
      onSubmit={onSubmit}
      aria-labelledby={`sections-${account.id}`}
      className="flex flex-col gap-md border-t border-border pt-md"
    >
      <h3 id={`sections-${account.id}`} className="type-h4 text-primary">
        Department Admin sections
      </h3>
      {formError && <Alert variant="error">{formError}</Alert>}
      <SectionCheckboxes
        idPrefix={`edit-${account.id}`}
        registration={register('scopes')}
        error={errors.scopes?.message}
      />
      <div>
        <Button
          type="submit"
          variant="secondary"
          loading={isSubmitting}
          disabled={!isDirty}
        >
          {isSubmitting ? 'Saving…' : 'Save sections'}
        </Button>
      </div>
    </form>
  );
}
