import {
  ConflictException,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { ErrorCode } from '../common/errors/error-codes.js';

export const organizationNotFound = (what: string) =>
  new NotFoundException(`This ${what} does not exist.`);

/** 409. Another session, team or title has this name. */
export class OrganizationItemExistsException extends ConflictException {
  constructor() {
    super({
      message: 'This name is already used.',
      code: ErrorCode.ORGANIZATION_ITEM_EXISTS,
    });
  }
}

/** 409. History refers to it, so it can only be retired. */
export class OrganizationItemInUseException extends ConflictException {
  constructor() {
    super({
      message: 'Positions refer to this entry, so it cannot be deleted.',
      code: ErrorCode.ORGANIZATION_ITEM_IN_USE,
    });
  }
}

/** 409. */
export class PositionExistsException extends ConflictException {
  constructor() {
    super({
      message: 'This member already holds this position in the session.',
      code: ErrorCode.POSITION_EXISTS,
    });
  }
}

/** 422. */
export class PositionAlreadyEndedException extends UnprocessableEntityException {
  constructor() {
    super({
      message: 'This position has already ended.',
      code: ErrorCode.POSITION_ALREADY_ENDED,
    });
  }
}
