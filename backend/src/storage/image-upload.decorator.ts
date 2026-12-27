import {
  applyDecorators,
  HttpCode,
  HttpStatus,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBody, ApiConsumes, ApiResponse } from '@nestjs/swagger';
import { ErrorResponseDto } from '../common/errors/error-response.dto.js';

/** Multer's file, reduced to the one part that is trusted: the bytes. */
export interface UploadedBytes {
  buffer: Buffer;
}

/** A route taking one picture in the multipart field `file`, kept in memory and capped in size. */
export const ImageUpload = (maxBytes: number) =>
  fileUpload(
    maxBytes,
    'PNG, JPEG or WebP',
    'Re-encoded without metadata.',
    'UNSUPPORTED_IMAGE',
  );

/** The same for one PDF, which is stored unchanged. */
export const PdfUpload = (maxBytes: number) =>
  fileUpload(maxBytes, 'PDF', 'Stored as it is.', 'UNSUPPORTED_DOCUMENT');

/** Either of them, for a private proof. */
export const DocumentUpload = (maxBytes: number) =>
  fileUpload(
    maxBytes,
    'PDF, PNG, JPEG or WebP',
    'Kept private.',
    'UNSUPPORTED_IMAGE',
  );

const fileUpload = (
  maxBytes: number,
  kinds: string,
  treatment: string,
  unsupported: string,
) =>
  applyDecorators(
    HttpCode(HttpStatus.OK),
    UseInterceptors(
      FileInterceptor('file', { limits: { fileSize: maxBytes, files: 1 } }),
    ),
    ApiConsumes('multipart/form-data'),
    ApiBody({
      description: `${kinds}, at most ${maxBytes / 1024 / 1024} MB. ${treatment}`,
      schema: {
        type: 'object',
        required: ['file'],
        properties: { file: { type: 'string', format: 'binary' } },
      },
    }),
    ...(
      [
        [
          HttpStatus.BAD_REQUEST,
          `VALIDATION_ERROR (no file) or ${unsupported}.`,
        ],
        [HttpStatus.PAYLOAD_TOO_LARGE, 'PAYLOAD_TOO_LARGE.'],
        [HttpStatus.SERVICE_UNAVAILABLE, 'STORAGE_UNAVAILABLE.'],
      ] as [HttpStatus, string][]
    ).map(([status, description]) =>
      ApiResponse({ status, type: ErrorResponseDto, description }),
    ),
  );
