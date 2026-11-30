/** `AdminAccountDto` (backend `auth/admin-accounts`). `email` is private: admin pages only. */
export interface AdminAccount {
  id: string;
  slug: string;
  fullName: string;
  email: string | null;
  membershipStatus: string;
  /** Every role, MEMBER included, sorted by code. */
  roles: string[];
  /** Content domain codes a Department Admin manages; empty otherwise. */
  scopes: string[];
  createdAt: string;
}

export interface AdminAccountList {
  items: AdminAccount[];
  total: number;
  page: number;
  pageSize: number;
}

/** `ContentDomainDto`: a section a Department Admin can manage. */
export interface ContentDomain {
  code: string;
  name: string;
  description: string | null;
}

export type AdminRole = 'DEPARTMENT_ADMIN' | 'EXECUTIVE_ADMIN' | 'SUPER_ADMIN';

export type AccountRoleFilter = 'ALL' | 'ADMINS' | 'MEMBERS' | AdminRole;

export type AccountSort = 'newest' | 'oldest' | 'name_asc' | 'name_desc';

export interface AccountListParams {
  search: string;
  role: AccountRoleFilter;
  sort: AccountSort;
  page: number;
}
