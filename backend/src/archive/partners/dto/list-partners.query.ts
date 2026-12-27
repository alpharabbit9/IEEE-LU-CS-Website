import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import type { PartnerType } from '../../../generated/prisma/enums.js';
import {
  PARTNER_GROUP_NAMES,
  PARTNER_TYPES,
  type PartnerGroup,
} from '../partner-groups.js';

export const PARTNER_STATUSES = ['current', 'past', 'removed'] as const;
export const PARTNER_SORTS = ['order', 'name', 'newest'] as const;

export class PublicPartnersQueryDto {
  @ApiProperty({ enum: PARTNER_GROUP_NAMES })
  @IsIn(PARTNER_GROUP_NAMES)
  group!: PartnerGroup;
}

export class ListPartnersQueryDto {
  @ApiPropertyOptional({ enum: PARTNER_GROUP_NAMES })
  @IsOptional()
  @IsIn(PARTNER_GROUP_NAMES)
  group?: PartnerGroup;

  @ApiPropertyOptional({ enum: PARTNER_TYPES })
  @IsOptional()
  @IsIn(PARTNER_TYPES)
  type?: PartnerType;

  @ApiPropertyOptional({
    enum: PARTNER_STATUSES,
    description: 'Left out: current and past, without removed ones.',
  })
  @IsOptional()
  @IsIn(PARTNER_STATUSES)
  status?: (typeof PARTNER_STATUSES)[number];

  @ApiPropertyOptional({ description: 'Part of the name.' })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @MaxLength(100)
  search?: string;

  @ApiPropertyOptional({ enum: PARTNER_SORTS, default: 'order' })
  @IsOptional()
  @IsIn(PARTNER_SORTS)
  sort: (typeof PARTNER_SORTS)[number] = 'order';

  @ApiPropertyOptional({ minimum: 1, default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page: number = 1;

  @ApiPropertyOptional({ minimum: 1, maximum: 100, default: 20 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  pageSize: number = 20;
}
