import { applyDecorators } from '@nestjs/common';
import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayUnique,
  IsArray,
  IsBoolean,
  IsIn,
  IsISO8601,
  IsOptional,
  IsString,
  IsUrl,
  IsUUID,
  Matches,
  MaxLength,
  MinLength,
  ValidateIf,
} from 'class-validator';
import {
  OptionalText,
  trimToNull,
} from '../../common/validation/optional-fields.js';

const oneLine = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim().replace(/\s+/g, ' ') : value;

/** `PartialType` accepts null for any field; a required column does not. */
const NotNull = () => ValidateIf((_object, value) => value !== undefined);

/** A moment with its offset, so it means the same on every server. */
const Moment = (description: string) =>
  applyDecorators(
    ApiProperty({ type: String, format: 'date-time', description }),
    NotNull(),
    IsISO8601({ strict: true }, { message: 'Enter a date and a time.' }),
    Matches(/T.*(Z|[+-]\d{2}:\d{2})$/, {
      message: 'The time needs an offset, like 2026-01-31T10:00:00+06:00.',
    }),
  );

export const OptionalWebAddress = (description: string) =>
  applyDecorators(
    ApiPropertyOptional({ type: String, nullable: true, description }),
    Transform(trimToNull),
    IsOptional(),
    IsUrl({ protocols: ['http', 'https'], require_protocol: true }),
    MaxLength(300),
  );

export class CreateEventDto {
  @ApiProperty({ minLength: 3, maxLength: 160 })
  @Transform(oneLine)
  @NotNull()
  @IsString()
  @MinLength(3)
  @MaxLength(160)
  title!: string;

  @ApiProperty({ format: 'uuid' })
  @NotNull()
  @IsUUID()
  categoryId!: string;

  @Moment('First moment of the event.')
  startAt!: string;

  @Moment('Last moment of the event; not before the start.')
  endAt!: string;

  @OptionalText(300, 'One or two sentences for the event card.')
  summary?: string | null;

  @OptionalText(30_000, 'Rich text; sanitised on write and read.')
  description?: string | null;

  @OptionalText(200)
  venue?: string | null;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  isOnline?: boolean;

  @OptionalWebAddress('Where to join an online event; public once published.')
  onlineUrl?: string | null;

  @OptionalText(60_000, 'Post-event report (EVT-10). Rich text.')
  reportContent?: string | null;

  @ApiPropertyOptional({
    default: false,
    description: 'Name the members who took part on the event page (EVT-12).',
  })
  @IsOptional()
  @IsBoolean()
  showParticipants?: boolean;

  @ApiPropertyOptional({ type: [String], format: 'uuid', maxItems: 30 })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(30)
  @ArrayUnique()
  @IsUUID('all', { each: true })
  partnerIds?: string[];
}

/** Only the fields sent are changed; null clears an optional one. */
export class UpdateEventDto extends PartialType(CreateEventDto, {
  skipNullProperties: false,
}) {}

export class SpeakerInputDto {
  @ApiPropertyOptional({
    type: String,
    format: 'uuid',
    nullable: true,
    description: 'A chapter member. Their name is used when `name` is empty.',
  })
  @Transform(trimToNull)
  @IsOptional()
  @IsUUID()
  memberId?: string | null;

  @OptionalText(120, 'Required for a guest.')
  name?: string | null;

  @OptionalText(160, 'For example “Senior Engineer, Example Ltd”.')
  designation?: string | null;

  @OptionalWebAddress('A page about the speaker.')
  profileUrl?: string | null;
}

export class MoveDto {
  @ApiProperty({ enum: ['up', 'down'] })
  @IsIn(['up', 'down'])
  direction!: 'up' | 'down';
}

export class CreateCategoryDto {
  @ApiProperty({ minLength: 2, maxLength: 60 })
  @Transform(oneLine)
  @NotNull()
  @IsString()
  @MinLength(2)
  @MaxLength(60)
  name!: string;

  @OptionalText(300)
  description?: string | null;
}

export class UpdateCategoryDto extends PartialType(CreateCategoryDto, {
  skipNullProperties: false,
}) {
  @ApiPropertyOptional({
    description:
      'A retired category stays on its events, but new ones cannot use it.',
  })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
