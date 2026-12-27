import {
  BadRequestException,
  PayloadTooLargeException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ErrorCode } from '../common/errors/error-codes.js';

/** 400. Not a readable PNG, JPEG or WebP, whatever the file claims to be. */
export class UnsupportedImageException extends BadRequestException {
  constructor() {
    super({
      message: 'Upload a PNG, JPEG or WebP picture.',
      code: ErrorCode.UNSUPPORTED_IMAGE,
    });
  }
}

/** 400. Not a PDF, whatever the file claims to be. */
export class UnsupportedDocumentException extends BadRequestException {
  constructor() {
    super({
      message: 'Upload a PDF file.',
      code: ErrorCode.UNSUPPORTED_DOCUMENT,
    });
  }
}

/** 413. */
export class FileTooLargeException extends PayloadTooLargeException {
  constructor(maxBytes: number) {
    super({
      message: `The file is larger than ${Math.round(maxBytes / 1024 / 1024)} MB.`,
      code: ErrorCode.PAYLOAD_TOO_LARGE,
    });
  }
}

/** 503. The storage provider refused or did not answer; nothing was changed. */
export class StorageUnavailableException extends ServiceUnavailableException {
  constructor() {
    super({
      message: 'Files cannot be saved right now. Please try again shortly.',
      code: ErrorCode.STORAGE_UNAVAILABLE,
    });
  }
}
