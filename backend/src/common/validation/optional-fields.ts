import { applyDecorators } from '@nestjs/common';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsISO8601,
  IsOptional,
  IsString,
  IsUrl,
  Matches,
  MaxLength,
} from 'class-validator';

/** Trims; an emptied optional field means "none". */
export const trimToNull = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() || null : value;

/** `YYYY-MM-DD`; null or blank clears it. */
export const OptionalDate = (description: string) =>
  applyDecorators(
    ApiPropertyOptional({
      type: String,
      format: 'date',
      nullable: true,
      description,
    }),
    Transform(trimToNull),
    IsOptional(),
    Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'Use a date like 2026-01-31.' }),
    IsISO8601({ strict: true }, { message: 'This date does not exist.' }),
  );

/** Trimmed text; null or blank clears it. */
export const OptionalText = (maxLength: number, description?: string) =>
  applyDecorators(
    ApiPropertyOptional({
      type: String,
      nullable: true,
      maxLength,
      description,
    }),
    Transform(trimToNull),
    IsOptional(),
    IsString(),
    MaxLength(maxLength),
  );

/** A full web address; null or blank clears it. */
export const OptionalUrl = (description: string) =>
  applyDecorators(
    ApiPropertyOptional({
      type: String,
      nullable: true,
      maxLength: 500,
      description,
    }),
    Transform(trimToNull),
    IsOptional(),
    IsUrl(
      { protocols: ['http', 'https'], require_protocol: true },
      { message: 'Use a full address, starting with https://.' },
    ),
    MaxLength(500),
  );
