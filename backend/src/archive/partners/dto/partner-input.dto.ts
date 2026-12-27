import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsIn,
  IsOptional,
  IsString,
  IsUrl,
  MaxLength,
  MinLength,
} from 'class-validator';
import {
  OptionalDate,
  trimToNull,
} from '../../../common/validation/optional-fields.js';
import type { PartnerType } from '../../../generated/prisma/enums.js';
import { PARTNER_TYPES } from '../partner-groups.js';

export class CreatePartnerDto {
  @ApiProperty({ maxLength: 120 })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().replace(/\s+/g, ' ') : value,
  )
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  name!: string;

  @ApiProperty({ enum: PARTNER_TYPES })
  @IsIn(PARTNER_TYPES)
  type!: PartnerType;

  @ApiPropertyOptional({
    type: String,
    nullable: true,
    description: 'http or https address.',
  })
  @Transform(trimToNull)
  @IsOptional()
  @IsUrl({ protocols: ['http', 'https'], require_protocol: true })
  @MaxLength(300)
  website?: string | null;

  @ApiPropertyOptional({ type: String, nullable: true, maxLength: 600 })
  @Transform(trimToNull)
  @IsOptional()
  @IsString()
  @MaxLength(600)
  description?: string | null;

  @OptionalDate('First day of the partnership.')
  startDate?: string | null;

  @OptionalDate('From this day on the partner is listed as past.')
  endDate?: string | null;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  isFeatured?: boolean;
}

/** Only the fields sent are changed; null clears an optional one. */
export class UpdatePartnerDto extends PartialType(CreatePartnerDto) {}

export class ArchivePartnerDto {
  @OptionalDate('Last day of the partnership; today when left out.')
  endDate?: string | null;
}

export class MovePartnerDto {
  @ApiProperty({ enum: ['up', 'down'] })
  @IsIn(['up', 'down'])
  direction!: 'up' | 'down';
}
