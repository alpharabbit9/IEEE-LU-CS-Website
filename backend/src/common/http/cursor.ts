import { BadRequestException } from '@nestjs/common';
import { isUUID } from 'class-validator';

/** The last row of a page: what the list is ordered by, then the id that breaks ties. */
export interface Cursor {
  value: string;
  id: string;
}

/** Opaque to clients, so the ordering behind it can change. */
export function encodeCursor({ value, id }: Cursor): string {
  return Buffer.from(JSON.stringify([value, id])).toString('base64url');
}

export function decodeCursor(text: string): Cursor {
  try {
    const parsed: unknown = JSON.parse(
      Buffer.from(text, 'base64url').toString('utf8'),
    );
    if (
      Array.isArray(parsed) &&
      parsed.length === 2 &&
      typeof parsed[0] === 'string' &&
      isUUID(parsed[1])
    ) {
      return { value: parsed[0], id: String(parsed[1]) };
    }
  } catch {
    // Falls through to the same answer as a well-formed but wrong cursor.
  }
  throw new BadRequestException({
    message: 'Validation failed',
    details: [{ field: 'cursor', messages: ['This page link is not valid.'] }],
  });
}
