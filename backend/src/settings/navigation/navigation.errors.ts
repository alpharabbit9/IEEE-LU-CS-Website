import { UnprocessableEntityException } from '@nestjs/common';
import { ErrorCode } from '../../common/errors/error-codes.js';

/**
 * Navigation rule violations (plan.md Phase 08, ADR 0010 §3). All 422 with a stable code; messages
 * are written for the committee members who will use the dashboard (ADM-01).
 */

export class NavigationParentInvalidException extends UnprocessableEntityException {
  constructor() {
    super({
      message:
        'The chosen parent does not exist or belongs to the other menu (header or footer).',
      code: ErrorCode.NAVIGATION_PARENT_INVALID,
    });
  }
}

export class NavigationDepthExceededException extends UnprocessableEntityException {
  constructor() {
    super({
      message:
        'Menus have at most two levels: an item can sit under a top-level item, but not under another sub-item, and an item with sub-items cannot be moved under another one.',
      code: ErrorCode.NAVIGATION_DEPTH_EXCEEDED,
    });
  }
}

export class NavigationCycleException extends UnprocessableEntityException {
  constructor() {
    super({
      message: 'An item cannot be placed under itself.',
      code: ErrorCode.NAVIGATION_CYCLE,
    });
  }
}

export class NavigationUrlRequiredException extends UnprocessableEntityException {
  constructor() {
    super({
      message:
        'A sub-item needs a link. Only a top-level heading may have none.',
      code: ErrorCode.NAVIGATION_URL_REQUIRED,
    });
  }
}

export class NavigationItemHasChildrenException extends UnprocessableEntityException {
  constructor() {
    super({
      message:
        'This item still has sub-items. Move or delete them first, or hide the item instead.',
      code: ErrorCode.NAVIGATION_ITEM_HAS_CHILDREN,
    });
  }
}

export class NavigationOrderMismatchException extends UnprocessableEntityException {
  constructor() {
    super({
      message:
        'The new order must list every item of that menu level exactly once. Reload and try again.',
      code: ErrorCode.NAVIGATION_ORDER_MISMATCH,
    });
  }
}

export class UnknownPermissionException extends UnprocessableEntityException {
  constructor(code: string) {
    super({
      message: `Unknown permission: ${code}.`,
      code: ErrorCode.UNKNOWN_PERMISSION,
    });
  }
}
