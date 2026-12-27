import {
  ConflictException,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { ErrorCode } from '../common/errors/error-codes.js';

export const certificateNotFound = () =>
  new NotFoundException('This certificate does not exist.');

/** 422. Revoking twice, or asking for the document of a revoked one. */
export class CertificateAlreadyRevokedException extends UnprocessableEntityException {
  constructor() {
    super({
      message: 'This certificate is revoked.',
      code: ErrorCode.CERTIFICATE_ALREADY_REVOKED,
    });
  }
}

/** 409. There is already a valid one for the same participation or achievement. */
export class CertificateAlreadyIssuedException extends ConflictException {
  constructor() {
    super({
      message: 'There is already a valid certificate for this.',
      code: ErrorCode.CERTIFICATE_ALREADY_ISSUED,
    });
  }
}
