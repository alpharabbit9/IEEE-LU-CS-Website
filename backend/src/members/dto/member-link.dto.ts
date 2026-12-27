import { ApiProperty } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsIn,
  IsUrl,
  MaxLength,
  ValidateNested,
} from 'class-validator';
import { applyDecorators } from '@nestjs/common';
import { MemberLinkType } from '../../generated/prisma/enums.js';

export const MAX_LINKS = 8;

export class MemberLinkDto {
  @ApiProperty({ enum: Object.values(MemberLinkType) })
  @IsIn(Object.values(MemberLinkType))
  type!: MemberLinkType;

  @ApiProperty({ description: 'http or https address.', maxLength: 300 })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsUrl({ protocols: ['http', 'https'], require_protocol: true })
  @MaxLength(300)
  url!: string;
}

/** The whole list, in display order; it replaces the stored one. */
export const LinksField = () =>
  applyDecorators(
    ApiProperty({ type: [MemberLinkDto], required: false }),
    IsArray(),
    ArrayMaxSize(MAX_LINKS),
    ValidateNested({ each: true }),
    Type(() => MemberLinkDto),
  );
