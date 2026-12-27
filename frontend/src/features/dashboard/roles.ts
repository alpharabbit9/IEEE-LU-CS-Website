/**
 * The roles that open the dashboard (ADM-04). This only decides what is shown: every dashboard API
 * call is still authorised by NestJS from the database (Architecture.md §72).
 */
export const ADMIN_ROLES: readonly string[] = [
  'DEPARTMENT_ADMIN',
  'EXECUTIVE_ADMIN',
  'SUPER_ADMIN',
];

export function hasAdminRole(roles: readonly string[]): boolean {
  return roles.some((role) => ADMIN_ROLES.includes(role));
}
