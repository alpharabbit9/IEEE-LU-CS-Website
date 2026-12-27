import {
  ConflictException,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { ErrorCode } from '../../common/errors/error-codes.js';

/** Bounds the work of one page and one save. */
export const MAX_ALBUM_ITEMS = 500;

export const albumNotFound = () =>
  new NotFoundException('This album does not exist or was removed.');
export const itemNotFound = () =>
  new NotFoundException('This photo or video does not exist or was removed.');

/** 422. The browser reported an upload that never arrived, or arrived too long ago. */
export class UploadNotFoundException extends UnprocessableEntityException {
  constructor() {
    super({
      message: 'The photo did not arrive. Please upload it again.',
      code: ErrorCode.UPLOAD_NOT_FOUND,
    });
  }
}

/** 409. An event leads to one album (GAL-06). */
export class EventAlbumExistsException extends ConflictException {
  constructor() {
    super({
      message: 'This event already has an album. Add the photos there.',
      code: ErrorCode.EVENT_ALBUM_EXISTS,
    });
  }
}

/** 422. */
export class AlbumFullException extends UnprocessableEntityException {
  constructor() {
    super({
      message: `An album holds at most ${MAX_ALBUM_ITEMS} photos and videos. Start another one.`,
      code: ErrorCode.GALLERY_ALBUM_FULL,
    });
  }
}
