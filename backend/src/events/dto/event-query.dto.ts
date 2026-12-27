import { applyDecorators } from '@nestjs/common';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { PageQueryDto } from '../../common/http/page-query.dto.js';
import { EVENT_STATUSES, type EventStatus } from '../event-status.js';

/** A blank value means "not filtered", so a submitted empty form still works. */
const blankToUndefined = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() || undefined : value;

const Year = () =>
  applyDecorators(
    ApiPropertyOptional({
      description: 'Year the event starts in, in Bangladesh time.',
      minimum: 1990,
      maximum: 2100,
    }),
    // One step, because `@Type` would first turn a blank value into 0.
    Transform(({ value }: { value: unknown }) =>
      typeof value === 'string' && value.trim() ? Number(value) : undefined,
    ),
    IsOptional(),
    IsInt(),
    Min(1990),
    Max(2100),
  );

const Status = () =>
  applyDecorators(
    ApiPropertyOptional({
      enum: EVENT_STATUSES,
      description: 'Derived from the dates (EVT-05). Left out: all.',
    }),
    Transform(blankToUndefined),
    IsOptional(),
    IsIn(EVENT_STATUSES),
  );

/** Filters of the public list, as they stand in the address of `/events` (EVT-01, EVT-02). */
export class PublicEventsQueryDto {
  @Status()
  status?: EventStatus;

  @Year()
  year?: number;

  @ApiPropertyOptional({ description: 'Slug of a category.', maxLength: 100 })
  @Transform(blankToUndefined)
  @IsOptional()
  @IsString()
  @MaxLength(100)
  category?: string;

  @ApiPropertyOptional({ description: '`nextCursor` of the previous page.' })
  @Transform(blankToUndefined)
  @IsOptional()
  @IsString()
  @MaxLength(400)
  cursor?: string;

  @ApiPropertyOptional({ minimum: 1, maximum: 50, default: 12 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  limit: number = 12;
}

export const EVENT_VIEWS = ['live', 'draft', 'published', 'archived'] as const;
export const EVENT_SORTS = [
  'start_desc',
  'start_asc',
  'title',
  'newest',
] as const;

export class AdminEventsQueryDto extends PageQueryDto {
  @Status()
  status?: EventStatus;

  @Year()
  year?: number;

  @ApiPropertyOptional({ format: 'uuid' })
  @Transform(blankToUndefined)
  @IsOptional()
  @IsUUID()
  categoryId?: string;

  @ApiPropertyOptional({
    enum: EVENT_VIEWS,
    default: 'live',
    description: '`live` is drafts and published events together.',
  })
  @IsOptional()
  @IsIn(EVENT_VIEWS)
  view: (typeof EVENT_VIEWS)[number] = 'live';

  @ApiPropertyOptional({ enum: EVENT_SORTS, default: 'start_desc' })
  @IsOptional()
  @IsIn(EVENT_SORTS)
  sort: (typeof EVENT_SORTS)[number] = 'start_desc';
}

export class MemberOptionsQueryDto {
  @ApiProperty({ description: 'Part of a name.', maxLength: 100 })
  @IsString()
  @MaxLength(100)
  search!: string;
}
