import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  HttpException,
  HttpStatus,
  ServiceUnavailableException,
  UnauthorizedException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { ErrorCode } from './error-codes.js';

/**
 * Exceptions that carry a stable `code` beyond what the HTTP status implies (AGENTS.md §8).
 * `AllExceptionsFilter` reads the `code` off the payload; the envelope shape is unchanged
 * (ADR 0002, ADR 0005 §10).
 */

/** 401. No usable principal: missing, malformed, expired token, or no live member behind it. */
export class UnauthenticatedException extends UnauthorizedException {
  constructor(message = 'Authentication required.') {
    super({ message, code: ErrorCode.UNAUTHENTICATED });
  }
}

/**
 * 503. The identity provider's signing keys could not be loaded, so no token can be checked right
 * now. Deliberately not 401: the caller's session may be perfectly valid (ADR 0005 §11).
 */
export class AuthProviderUnavailableException extends ServiceUnavailableException {
  constructor(
    message = 'Sign-in cannot be verified right now. Please try again shortly.',
  ) {
    super({ message, code: ErrorCode.AUTH_PROVIDER_UNAVAILABLE });
  }
}

/** 403. The principal is known but lacks the permission the route requires. */
export class InsufficientPermissionException extends ForbiddenException {
  constructor(permission: string) {
    super({
      message: `This action requires the "${permission}" permission.`,
      code: ErrorCode.INSUFFICIENT_PERMISSION,
    });
  }
}

/**
 * 422. No live roster member has this IEEE ID *and* this name. One answer for both cases, so the
 * sign-up endpoint does not reveal which IEEE IDs exist (ADR 0006 §3).
 */
export class InvalidIeeeIdException extends UnprocessableEntityException {
  constructor() {
    super({
      message:
        'Invalid IEEE ID. No club member with this IEEE ID and name is on the chapter roster.',
      code: ErrorCode.INVALID_IEEE_ID,
    });
  }
}

/** 409. The roster member already has an account. Only reachable once ID and name both matched. */
export class AccountAlreadyExistsException extends ConflictException {
  constructor() {
    super({
      message:
        'An account already exists for this IEEE ID. Sign in, or reset your password if you forgot it.',
      code: ErrorCode.ACCOUNT_ALREADY_EXISTS,
    });
  }
}

/** 409. The email belongs to another account or member. */
export class EmailAlreadyRegisteredException extends ConflictException {
  constructor(
    message = 'This email address is already used by another account.',
  ) {
    super({ message, code: ErrorCode.EMAIL_ALREADY_REGISTERED });
  }

  /** For a Super Admin inviting someone who already has an account (ADR 0008 §1). */
  static forInvitation(): EmailAlreadyRegisteredException {
    return new EmailAlreadyRegisteredException(
      'This email address already has an account. Find the person in the list and give them a role there.',
    );
  }

  /** For an admin approving an application (ADR 0016 §3). */
  static forApplicant(): EmailAlreadyRegisteredException {
    return new EmailAlreadyRegisteredException(
      'This person already has a member account.',
    );
  }
}

/**
 * 422. The identity provider would not send the invitation email to this address, for example
 * because its built-in mail service only delivers to the project's team (ADR 0008 §7).
 */
export class InviteNotSentException extends UnprocessableEntityException {
  constructor(
    message = 'The invitation email could not be sent to this address. Ask the website maintainer to check the email settings, or try a different address.',
  ) {
    super({ message, code: ErrorCode.INVITE_NOT_SENT });
  }
}

/** 429. The identity provider's limit on outgoing emails was reached (ADR 0008 §7). */
export class InviteRateLimitedException extends HttpException {
  constructor() {
    super(
      {
        message:
          'Too many invitation emails were sent recently. Please try again in an hour.',
        code: ErrorCode.RATE_LIMITED,
      },
      HttpStatus.TOO_MANY_REQUESTS,
    );
  }
}

/** 409. The student ID belongs to another member. */
export class StudentIdAlreadyRegisteredException extends ConflictException {
  constructor() {
    super({
      message: 'This student ID is already registered to another member.',
      code: ErrorCode.STUDENT_ID_ALREADY_REGISTERED,
    });
  }
}

/** 422. The identity provider's password policy rejected the password. */
export class WeakPasswordException extends UnprocessableEntityException {
  constructor() {
    super({
      message:
        'This password is too weak. Use a longer password that is hard to guess.',
      code: ErrorCode.WEAK_PASSWORD,
    });
  }
}

/** 403. A Department Admin reaching into a content domain outside `admin_scopes` (ROLE-02). */
export class ResourceOutsideAdminScopeException extends ForbiddenException {
  constructor(domainCode: string) {
    super({
      message: `The "${domainCode}" content domain is outside your administrative scope.`,
      code: ErrorCode.RESOURCE_OUTSIDE_ADMIN_SCOPE,
    });
  }
}

/** 400 in the shape the validation pipe uses, for rules that need stored records. */
export const invalidField = (field: string, message: string) =>
  new BadRequestException({
    message: 'Validation failed',
    details: [{ field, messages: [message] }],
  });
