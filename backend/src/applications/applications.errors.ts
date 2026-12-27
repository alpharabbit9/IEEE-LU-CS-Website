import {
  ConflictException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { ErrorCode } from '../common/errors/error-codes.js';

/** 409. This address already has an application that nobody has decided yet. */
export class ApplicationAlreadyOpenException extends ConflictException {
  constructor() {
    super({
      message:
        'An application from this email address is already being reviewed.',
      code: ErrorCode.APPLICATION_ALREADY_OPEN,
    });
  }
}

/** 422. The step does not exist from the application's current status (APP-02). */
export class ApplicationTransitionInvalidException extends UnprocessableEntityException {
  constructor(from: string) {
    super({
      message: `This is not possible for an application that is ${from.toLowerCase().replace('_', ' ')}.`,
      code: ErrorCode.APPLICATION_TRANSITION_INVALID,
    });
  }
}
