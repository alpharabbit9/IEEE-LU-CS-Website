/**
 * The authorization vocabulary. `prisma/seed.ts` holds the same codes as seed *data* (with display
 * names and descriptions); `role-codes.spec.ts` asserts the two never drift (ADR 0005 §6).
 */
export const RoleCode = {
  MEMBER: 'MEMBER',
  DEPARTMENT_ADMIN: 'DEPARTMENT_ADMIN',
  EXECUTIVE_ADMIN: 'EXECUTIVE_ADMIN',
  SUPER_ADMIN: 'SUPER_ADMIN',
} as const;

export type RoleCode = (typeof RoleCode)[keyof typeof RoleCode];

/** Roles that administer the whole chapter, so `admin_scopes` does not narrow them (prd.md §3.4). */
export const CHAPTER_WIDE_ROLES: readonly string[] = [
  RoleCode.EXECUTIVE_ADMIN,
  RoleCode.SUPER_ADMIN,
];

/** Roles whose accounts only a Super Admin may manage (prd.md §3.4, Architecture.md §82). */
export const ADMIN_ROLES: readonly string[] = [
  RoleCode.DEPARTMENT_ADMIN,
  RoleCode.EXECUTIVE_ADMIN,
  RoleCode.SUPER_ADMIN,
];
