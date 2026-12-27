import {
  BadRequestException,
  ConflictException,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { ErrorCode } from '../common/errors/error-codes.js';

export const memberNotFound = () =>
  new NotFoundException('This member does not exist or was removed.');

/** 400 in the shape the validation pipe uses, for rules that need the stored record. */
export const invalidField = (field: string, message: string) =>
  new BadRequestException({
    message: 'Validation failed',
    details: [{ field, messages: [message] }],
  });

/** 409. The IEEE number belongs to another member. */
export class IeeeIdAlreadyRegisteredException extends ConflictException {
  constructor() {
    super({
      message: 'This IEEE number is already registered to another member.',
      code: ErrorCode.IEEE_ID_ALREADY_REGISTERED,
    });
  }
}

/** 422. The email is also how this person signs in (ADR 0019 §4). */
export class MemberEmailLinkedException extends UnprocessableEntityException {
  constructor() {
    super({
      message:
        'This member signs in with this email address, so it cannot be changed here.',
      code: ErrorCode.MEMBER_EMAIL_LINKED,
    });
  }
}

/** 422. Removing the record would also remove an admin's access (ADR 0019 §5). */
export class MemberHasAdminRoleException extends UnprocessableEntityException {
  constructor() {
    super({
      message:
        'This member has an admin role. A Super Admin must take the role away first.',
      code: ErrorCode.MEMBER_HAS_ADMIN_ROLE,
    });
  }
}
