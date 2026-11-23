import {
  ForbiddenException,
  ServiceUnavailableException,
  UnauthorizedException,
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
  constructor() {
    super({
      message:
        'Sign-in cannot be verified right now. Please try again shortly.',
      code: ErrorCode.AUTH_PROVIDER_UNAVAILABLE,
    });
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

/** 403. A Department Admin reaching into a content domain outside `admin_scopes` (ROLE-02). */
export class ResourceOutsideAdminScopeException extends ForbiddenException {
  constructor(domainCode: string) {
    super({
      message: `The "${domainCode}" content domain is outside your administrative scope.`,
      code: ErrorCode.RESOURCE_OUTSIDE_ADMIN_SCOPE,
    });
  }
}
