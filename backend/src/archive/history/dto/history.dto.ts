import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsIn,
  IsISO8601,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';
import { applyDecorators } from '@nestjs/common';
import { PageQueryDto } from '../../../common/http/page-query.dto.js';
import {
  OptionalText,
  trimToNull,
} from '../../../common/validation/optional-fields.js';

/** What an entry can point to. The order is also the one links are shown in. */
export const LINK_KINDS = [
  'EVENT',
  'SESSION',
  'PROJECT',
  'ACHIEVEMENT',
  'PUBLICATION',
] as const;
export type LinkKind = (typeof LINK_KINDS)[number];

const nullable = { type: String, nullable: true } as const;
const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;
const OptionalId = () =>
  applyDecorators(
    ApiPropertyOptional({ ...nullable, format: 'uuid' }),
    Transform(trimToNull),
    IsOptional(),
    IsUUID(),
  );

export class CreateEntryDto {
  @ApiProperty({ minLength: 3, maxLength: 160 })
  @Transform(trim)
  @IsString()
  @MinLength(3)
  @MaxLength(160)
  title!: string;

  @OptionalText(2000)
  description?: string | null;

  @ApiProperty({ format: 'date', description: 'From 1950 on.' })
  @Matches(/^(19[5-9]\d|20\d\d)-\d{2}-\d{2}$/, { message: 'Choose a date.' })
  @IsISO8601({ strict: true }, { message: 'This date does not exist.' })
  entryDate!: string;

  @OptionalId() eventId?: string | null;
  @OptionalId() projectId?: string | null;
  @OptionalId() achievementId?: string | null;
  @OptionalId() publicationId?: string | null;
  @OptionalId() sessionId?: string | null;
}

export class UpdateEntryDto extends PartialType(CreateEntryDto) {}

export class EntriesQueryDto extends PageQueryDto {
  @ApiPropertyOptional({ description: 'Removed entries instead.' })
  @Transform(({ value }: { value: unknown }) => value === 'true')
  @IsBoolean()
  removed: boolean = false;

  @ApiPropertyOptional({ enum: ['newest', 'oldest'], default: 'newest' })
  @IsOptional()
  @IsIn(['newest', 'oldest'])
  sort: 'newest' | 'oldest' = 'newest';
}

export class LinkOptionsQueryDto {
  @ApiProperty({ enum: LINK_KINDS })
  @IsIn(LINK_KINDS)
  kind!: LinkKind;

  @ApiPropertyOptional({ maxLength: 100 })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() || undefined : value,
  )
  @IsOptional()
  @IsString()
  @MaxLength(100)
  search?: string;
}

export class LinkOptionDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty() title!: string;
  @ApiProperty() year!: number;
}

/** A record an entry points to. Left out while the public may not see it (HIS-03). */
export class HistoryLinkDto {
  @ApiProperty({ enum: LINK_KINDS }) kind!: LinkKind;
  @ApiProperty() title!: string;
  @ApiProperty({
    description:
      'Slug of the event, project or publication; name of the session; id of the achievement.',
  })
  key!: string;
  @ApiProperty({
    ...nullable,
    description: 'Profile address of somebody it belongs to.',
  })
  member!: string | null;
}

export class HistoryEntryDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty() title!: string;
  @ApiProperty(nullable) description!: string | null;
  @ApiProperty({ format: 'date' }) entryDate!: string;
  @ApiProperty(nullable) imageUrl!: string | null;
  @ApiProperty({ type: [HistoryLinkDto] }) links!: HistoryLinkDto[];
}

export class HistoryYearDto {
  @ApiProperty() year!: number;
  @ApiProperty({
    type: [String],
    description: 'Committees that began this year, for `/team/<session>`.',
  })
  sessions!: string[];
  @ApiProperty({ type: [HistoryEntryDto] }) entries!: HistoryEntryDto[];
}

export class HistoryDto {
  @ApiProperty({
    type: [HistoryYearDto],
    description: 'The earliest first; a year without anything is left out.',
  })
  years!: HistoryYearDto[];
}

export class AdminLinkDto {
  @ApiProperty({ enum: LINK_KINDS }) kind!: LinkKind;
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty() title!: string;
  @ApiProperty({ description: 'False: visitors do not see this link now.' })
  isPublic!: boolean;
}

export class AdminEntryDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty() title!: string;
  @ApiProperty(nullable) description!: string | null;
  @ApiProperty({ format: 'date' }) entryDate!: string;
  @ApiProperty(nullable) imageUrl!: string | null;
  @ApiProperty({ type: [AdminLinkDto] }) links!: AdminLinkDto[];
  @ApiProperty(nullable) deletedAt!: string | null;
}

export class AdminEntryListDto {
  @ApiProperty({ type: [AdminEntryDto] }) items!: AdminEntryDto[];
  @ApiProperty() total!: number;
  @ApiProperty() page!: number;
  @ApiProperty() pageSize!: number;
}
