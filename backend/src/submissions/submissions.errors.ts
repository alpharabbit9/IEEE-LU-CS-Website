import {
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { ErrorCode } from '../common/errors/error-codes.js';
import type { SubmissionStatus } from './submission-status.js';

export const submissionNotFound = () =>
  new NotFoundException('This submission does not exist.');

/** 422. For example a second admin approving what the first one just approved. */
export class SubmissionTransitionInvalidException extends UnprocessableEntityException {
  constructor(from: SubmissionStatus, to: SubmissionStatus) {
    super({
      message: `A submission that is ${from} cannot become ${to}.`,
      code: ErrorCode.SUBMISSION_TRANSITION_INVALID,
    });
  }
}

/** 422. The content cannot be edited by this person in its present state. */
export class SubmissionLockedException extends UnprocessableEntityException {
  constructor(status: SubmissionStatus) {
    super({
      message: `This cannot be edited while it is ${status}.`,
      code: ErrorCode.SUBMISSION_LOCKED,
    });
  }
}
