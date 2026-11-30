import {
  ConflictException,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { ErrorCode } from '../common/errors/error-codes.js';

/**
 * Role and scope rule violations (ADR 0008 §4). Each carries a stable code; the messages are
 * written for the committee members who use the dashboard (ADM-01).
 */

/** 422. A Department Admin without a section could administer nothing. */
export class DepartmentAdminScopeRequiredException extends UnprocessableEntityException {
  constructor() {
    super({
      message: 'A Department Admin needs at least one section to manage.',
      code: ErrorCode.DEPARTMENT_ADMIN_SCOPE_REQUIRED,
    });
  }
}

/** 422. Sections narrow the Department Admin role only; other roles are chapter-wide. */
export class ScopesRequireDepartmentAdminException extends UnprocessableEntityException {
  constructor() {
    super({
      message:
        'Sections only apply to Department Admins. Executive and Super Admins manage every section.',
      code: ErrorCode.SCOPES_REQUIRE_DEPARTMENT_ADMIN,
    });
  }
}

/** 422. A section code that is not a seeded `content_domains.code`. */
export class UnknownContentDomainException extends UnprocessableEntityException {
  constructor(codes: readonly string[]) {
    super({
      message: `Unknown section: ${codes.join(', ')}.`,
      code: ErrorCode.UNKNOWN_CONTENT_DOMAIN,
    });
  }
}

/** 409. The account already holds the role. */
export class RoleAlreadyAssignedException extends ConflictException {
  constructor() {
    super({
      message: 'This account already has that role.',
      code: ErrorCode.ROLE_ALREADY_ASSIGNED,
    });
  }
}

/** 404. The account does not hold the role being removed. */
export class RoleNotAssignedException extends NotFoundException {
  constructor() {
    super({
      message: 'This account does not have that role.',
      code: ErrorCode.ROLE_NOT_ASSIGNED,
    });
  }
}

/** 422. Removing this Super Admin would leave the chapter with none (plan.md Phase 06). */
export class LastSuperAdminException extends UnprocessableEntityException {
  constructor() {
    super({
      message:
        'This is the only Super Admin. Make someone else a Super Admin before removing this role.',
      code: ErrorCode.LAST_SUPER_ADMIN,
    });
  }
}
