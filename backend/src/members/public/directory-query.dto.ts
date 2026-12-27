import { applyDecorators } from '@nestjs/common';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

/** A blank value means "not filtered", so a submitted empty form still works. */
const TextFilter = (maxLength: number, description: string) =>
  applyDecorators(
    ApiPropertyOptional({ description, maxLength }),
    Transform(({ value }: { value: unknown }) =>
      typeof value === 'string' ? value.trim() || undefined : value,
    ),
    IsOptional(),
    IsString(),
    MaxLength(maxLength),
  );

/** Name search and cursor paging of a public list of members. */
export class MemberPageQueryDto {
  @TextFilter(100, 'A name or part of one; small typing mistakes are forgiven.')
  search?: string;

  @TextFilter(400, '`nextCursor` of the previous page.')
  cursor?: string;

  @ApiPropertyOptional({ minimum: 1, maximum: 60, default: 24 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(60)
  limit: number = 24;
}

export class AlumniQueryDto extends MemberPageQueryDto {
  @TextFilter(20, 'Served in this session, e.g. 2025-2026.')
  session?: string;

  @TextFilter(80, 'Slug of a position they held.')
  position?: string;
}

export class DirectoryQueryDto extends MemberPageQueryDto {
  @TextFilter(120, 'Exact department.')
  department?: string;

  @TextFilter(60, 'Exact batch. Members who hide their batch are left out.')
  batch?: string;

  @TextFilter(80, 'Slug of a position they hold now.')
  position?: string;

  @TextFilter(80, 'Slug of a team they serve in now.')
  team?: string;
}
