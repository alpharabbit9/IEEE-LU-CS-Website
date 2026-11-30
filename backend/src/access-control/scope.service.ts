import { Injectable } from '@nestjs/common';
import type { Principal } from '../auth/principal.js';
import { ResourceOutsideAdminScopeException } from '../common/errors/app-exceptions.js';
import { CHAPTER_WIDE_ROLES, RoleCode } from './role-codes.js';

/**
 * Department Admin scoping (ROLE-02): the domains an admin may act in are rows in `admin_scopes`,
 * never a hardcoded list per person. Executive and Super Admin administer the whole chapter, so
 * scoping does not narrow them (prd.md §3.4, ADR 0005 §6).
 */
@Injectable()
export class ScopeService {
  /** @param domainCode a `content_domains.code`, for example `EVENTS`. */
  isWithinScope(principal: Principal, domainCode: string): boolean {
    if (principal.roles.some((role) => CHAPTER_WIDE_ROLES.includes(role))) {
      return true;
    }
    if (principal.roles.includes(RoleCode.DEPARTMENT_ADMIN)) {
      return principal.scopes.includes(domainCode);
    }
    // A plain member administers nothing; the permission check is what grants member-level access.
    return false;
  }

  /** Throws 403 `RESOURCE_OUTSIDE_ADMIN_SCOPE` when the domain is outside the admin's scope. */
  assertWithinScope(principal: Principal, domainCode: string): void {
    if (!this.isWithinScope(principal, domainCode)) {
      throw new ResourceOutsideAdminScopeException(domainCode);
    }
  }
}
