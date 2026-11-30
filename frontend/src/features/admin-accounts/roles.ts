import type { AccountRoleFilter, AccountSort, AdminRole } from './types';

/**
 * Display text for roles. The codes come from the API; nothing here grants access (ROLE-01).
 * Plain language for committee members (ADM-01).
 */
export const ADMIN_ROLES: readonly {
  code: AdminRole;
  label: string;
  hint: string;
}[] = [
  {
    code: 'DEPARTMENT_ADMIN',
    label: 'Department Admin',
    hint: 'Manages only the sections you choose, for example Gallery.',
  },
  {
    code: 'EXECUTIVE_ADMIN',
    label: 'Executive Admin',
    hint: 'Manages all chapter content and members, but not admin accounts or site settings.',
  },
  {
    code: 'SUPER_ADMIN',
    label: 'Super Admin',
    hint: 'Full control, including admin accounts and site settings.',
  },
];

const LABELS = new Map<string, string>(
  ADMIN_ROLES.map(({ code, label }) => [code, label]),
);

export function roleLabel(code: string): string {
  return LABELS.get(code) ?? (code === 'MEMBER' ? 'Member' : code);
}

/** "a Super Admin", "an Executive Admin". */
export function withArticle(label: string): string {
  return /^[AEIOU]/.test(label) ? `an ${label}` : `a ${label}`;
}

/** The admin roles an account holds, in display order; empty means "Member". */
export function adminRolesOf(roles: readonly string[]): AdminRole[] {
  return ADMIN_ROLES.map(({ code }) => code).filter((code) =>
    roles.includes(code),
  );
}

export const ROLE_FILTERS: readonly {
  value: AccountRoleFilter;
  label: string;
}[] = [
  { value: 'ALL', label: 'All accounts' },
  { value: 'ADMINS', label: 'Admins only' },
  { value: 'MEMBERS', label: 'Members only' },
  { value: 'SUPER_ADMIN', label: 'Super Admins' },
  { value: 'EXECUTIVE_ADMIN', label: 'Executive Admins' },
  { value: 'DEPARTMENT_ADMIN', label: 'Department Admins' },
];

export const SORTS: readonly { value: AccountSort; label: string }[] = [
  { value: 'newest', label: 'Newest first' },
  { value: 'oldest', label: 'Oldest first' },
  { value: 'name_asc', label: 'Name A–Z' },
  { value: 'name_desc', label: 'Name Z–A' },
];
