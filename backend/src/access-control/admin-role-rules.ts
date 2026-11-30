import {
  DepartmentAdminScopeRequiredException,
  ScopesRequireDepartmentAdminException,
} from './access-control.errors.js';
import { RoleCode } from './role-codes.js';

/**
 * A Department Admin needs at least one section, and only a Department Admin carries sections:
 * Executive and Super Admins are chapter-wide (prd.md §3.4, ADR 0008 §4).
 */
export function assertScopesFitRole(
  roleCode: string,
  scopes: readonly string[],
): void {
  if (roleCode === RoleCode.DEPARTMENT_ADMIN) {
    if (scopes.length === 0) throw new DepartmentAdminScopeRequiredException();
    return;
  }
  if (scopes.length > 0) throw new ScopesRequireDepartmentAdminException();
}
