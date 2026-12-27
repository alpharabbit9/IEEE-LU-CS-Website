import { ApiProperty } from '@nestjs/swagger';
import type { PartnerType } from '../../../generated/prisma/enums.js';
import {
  PARTNER_GROUP_NAMES,
  PARTNER_TYPES,
  type PartnerGroup,
} from '../partner-groups.js';

const nullableText = { type: String, nullable: true } as const;
const nullableDate = { ...nullableText, format: 'date' } as const;

/** Everything the public site may know about a partner (SPO-01). */
export class PublicPartnerDto {
  @ApiProperty()
  slug!: string;

  @ApiProperty()
  name!: string;

  @ApiProperty({ enum: PARTNER_TYPES })
  type!: PartnerType;

  @ApiProperty(nullableText)
  logoUrl!: string | null;

  @ApiProperty(nullableText)
  website!: string | null;

  @ApiProperty(nullableText)
  description!: string | null;

  @ApiProperty(nullableDate)
  startDate!: string | null;

  @ApiProperty(nullableDate)
  endDate!: string | null;

  @ApiProperty()
  isFeatured!: boolean;
}

export class PublicPartnerTypeDto {
  @ApiProperty({ enum: PARTNER_TYPES })
  type!: PartnerType;

  @ApiProperty({ type: [PublicPartnerDto] })
  partners!: PublicPartnerDto[];
}

export class PublicPartnersDto {
  @ApiProperty({ enum: PARTNER_GROUP_NAMES })
  group!: PartnerGroup;

  @ApiProperty({
    type: [PublicPartnerTypeDto],
    description:
      'Current partners by type. A type without partners is left out.',
  })
  current!: PublicPartnerTypeDto[];

  @ApiProperty({
    type: [PublicPartnerDto],
    description: 'Partnerships that have ended, latest first (SPO-04).',
  })
  past!: PublicPartnerDto[];
}

export class AdminPartnerDto extends PublicPartnerDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ description: 'The end date has been reached.' })
  isPast!: boolean;

  @ApiProperty({ format: 'date-time' })
  createdAt!: string;

  @ApiProperty({ format: 'date-time' })
  updatedAt!: string;

  @ApiProperty({
    ...nullableText,
    format: 'date-time',
    description: 'Set while the partner is removed; it can be restored.',
  })
  deletedAt!: string | null;
}

export class AdminPartnerListDto {
  @ApiProperty({ type: [AdminPartnerDto] })
  items!: AdminPartnerDto[];

  @ApiProperty()
  total!: number;

  @ApiProperty()
  page!: number;

  @ApiProperty()
  pageSize!: number;
}
