import { ForbiddenException, Injectable } from '@nestjs/common';
import type { Principal } from '../auth/principal.js';
import { ErrorCode } from '../common/errors/error-codes.js';
import { ADMIN_ROLES, RoleCode } from './role-codes.js';

/** 403. Reaching for an account that holds an administrative role without being a Super Admin. */
export class AdminManagementForbiddenException extends ForbiddenException {
  constructor() {
    super({
      message:
        'Only a Super Admin can manage an account that holds an administrative role.',
      code: ErrorCode.INSUFFICIENT_PERMISSION,
    });
  }
}

/**
 * The rule behind "Executive Admin cannot manage Super Admin" (Architecture.md §82), stated as
 * prd.md §3.4 puts it: *Admin accounts & role assignment* is Super Admin territory. Managing an
 * ordinary member is left to the permission check; managing an admin needs SUPER_ADMIN.
 */
@Injectable()
export class AdminManagementPolicy {
  canManage(actor: Principal, target: { roles: readonly string[] }): boolean {
    const targetIsAdmin = target.roles.some((role) =>
      ADMIN_ROLES.includes(role),
    );
    if (!targetIsAdmin) return true;
    return actor.roles.includes(RoleCode.SUPER_ADMIN);
  }

  assertCanManage(
    actor: Principal,
    target: { roles: readonly string[] },
  ): void {
    if (!this.canManage(actor, target)) {
      throw new AdminManagementForbiddenException();
    }
  }
}
