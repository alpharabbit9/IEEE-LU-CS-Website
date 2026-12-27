import { applyDecorators } from '@nestjs/common';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayUnique,
  IsArray,
  IsBoolean,
  IsEmail,
  IsIn,
  IsInt,
  IsISO8601,
  IsOptional,
  IsString,
  Length,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { PublicFormDto } from '../../common/bot-check/bot-check.js';
import { PageQueryDto } from '../../common/http/page-query.dto.js';
import {
  OptionalText,
  trimToNull,
} from '../../common/validation/optional-fields.js';
import {
  REGISTRATION_FIELD_KEYS,
  type RegistrationFieldKey,
} from './registration-fields.js';

const nullable = { type: String, nullable: true } as const;
/** Written out here too: importing the list would close a cycle with `registration-state.ts`. */
const STATUSES = ['COMING_SOON', 'OPEN', 'CLOSED', 'FULL'] as const;

const oneLine = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : value;

/** `POST /events/:slug/registrations`. Which of the optional ones are needed depends on the event. */
export class CreateRegistrationDto extends PublicFormDto {
  @ApiProperty({ minLength: 2, maxLength: 120 })
  @Transform(oneLine)
  @IsString()
  @Length(2, 120)
  name!: string;

  @ApiProperty({ format: 'email', maxLength: 254 })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsEmail()
  @MaxLength(254)
  email!: string;

  @ApiPropertyOptional({ ...nullable, description: 'Student or member ID.' })
  @Transform(trimToNull)
  @IsOptional()
  @Matches(/^[A-Za-z0-9-]{1,32}$/, {
    message: 'Use up to 32 letters, digits or hyphens.',
  })
  studentId?: string | null;

  @OptionalText(100)
  department?: string | null;

  @OptionalText(20)
  batch?: string | null;

  @ApiPropertyOptional(nullable)
  @Transform(trimToNull)
  @IsOptional()
  @Matches(/^\+?(?:[ ()-]*\d){7,15}[ ()-]*$/, {
    message: 'Enter a phone number of 7 to 15 digits.',
  })
  @MaxLength(30)
  phone?: string | null;
}

export class RegistrationFieldDto {
  @ApiProperty({ enum: REGISTRATION_FIELD_KEYS })
  @IsIn(REGISTRATION_FIELD_KEYS)
  key!: RegistrationFieldKey;

  @ApiProperty()
  @IsBoolean()
  isRequired!: boolean;
}

export class RegistrationFieldSettingDto extends RegistrationFieldDto {
  @ApiProperty()
  @IsBoolean()
  isEnabled!: boolean;
}

const OptionalMoment = (description: string) =>
  applyDecorators(
    ApiProperty({ ...nullable, format: 'date-time', description }),
    Transform(trimToNull),
    IsOptional(),
    IsISO8601({ strict: true }, { message: 'Enter a date and a time.' }),
    Matches(/T.*(Z|[+-]\d{2}:\d{2})$/, {
      message: 'The time needs an offset, like 2026-01-31T10:00:00+06:00.',
    }),
  );

/** `PUT /admin/events/:id/registration`: the whole configuration. */
export class RegistrationSettingsDto {
  @ApiProperty()
  @IsBoolean()
  isEnabled!: boolean;

  @OptionalMoment('Null: open as soon as it is enabled.')
  openAt!: string | null;

  @OptionalMoment('Null: until the event starts.')
  closeAt!: string | null;

  @ApiProperty({ type: Number, nullable: true, minimum: 1, maximum: 100_000 })
  @IsOptional()
  @IsInt({ message: 'Enter a whole number.' })
  @Min(1, { message: 'Enter at least 1.' })
  @Max(100_000)
  capacity!: number | null;

  @ApiProperty({
    type: [RegistrationFieldSettingDto],
    description: 'Name and email are always asked for, whatever is sent.',
  })
  @IsArray()
  @ArrayMaxSize(REGISTRATION_FIELD_KEYS.length)
  @ArrayUnique(({ key }: RegistrationFieldSettingDto) => key)
  @ValidateNested({ each: true })
  @Type(() => RegistrationFieldSettingDto)
  fields!: RegistrationFieldSettingDto[];
}

/** What a visitor needs to register: the state and the form to show. */
export class PublicRegistrationDto {
  @ApiProperty({ enum: STATUSES, description: 'Derived (EVT-11).' })
  status!: (typeof STATUSES)[number];
  @ApiProperty(nullable) openAt!: string | null;
  @ApiProperty({ format: 'date-time' }) closeAt!: string;
  @ApiProperty({ type: Number, nullable: true, description: 'Null: no limit.' })
  capacity!: number | null;
  @ApiProperty({ type: Number, nullable: true }) placesLeft!: number | null;
  @ApiProperty({ type: [RegistrationFieldDto], description: 'In form order.' })
  fields!: RegistrationFieldDto[];
}

export class AdminRegistrationDto {
  @ApiProperty() isEnabled!: boolean;
  @ApiProperty(nullable) openAt!: string | null;
  @ApiProperty(nullable) closeAt!: string | null;
  @ApiProperty({ type: Number, nullable: true }) capacity!: number | null;
  @ApiProperty({ type: [RegistrationFieldSettingDto] })
  fields!: RegistrationFieldSettingDto[];
  @ApiProperty({ enum: STATUSES, nullable: true })
  status!: (typeof STATUSES)[number] | null;
  @ApiProperty() registeredCount!: number;
}

export const REGISTRATION_SORTS = ['newest', 'oldest', 'name'] as const;

export class RegistrationsQueryDto extends PageQueryDto {
  @ApiPropertyOptional({ enum: ['member', 'guest'] })
  @Transform(({ value }: { value: unknown }) => value || undefined)
  @IsOptional()
  @IsIn(['member', 'guest'])
  who?: 'member' | 'guest';

  @ApiPropertyOptional({ enum: REGISTRATION_SORTS, default: 'newest' })
  @IsOptional()
  @IsIn(REGISTRATION_SORTS)
  sort: (typeof REGISTRATION_SORTS)[number] = 'newest';
}

/** As submitted: a later change to the member's profile does not show here (schema.md §10.4). */
export class RegistrationRowDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty({
    ...nullable,
    description: 'Set when a signed-in member registered.',
  })
  memberId!: string | null;
  @ApiProperty() name!: string;
  @ApiProperty() email!: string;
  @ApiProperty(nullable) studentId!: string | null;
  @ApiProperty(nullable) department!: string | null;
  @ApiProperty(nullable) batch!: string | null;
  @ApiProperty(nullable) phone!: string | null;
  @ApiProperty({ format: 'date-time' }) registeredAt!: string;
  @ApiProperty({
    type: [String],
    description: 'Roles already confirmed for this person at the event.',
  })
  confirmedRoles!: string[];
}

export class RegistrationListDto {
  @ApiProperty({ type: [RegistrationRowDto] }) items!: RegistrationRowDto[];
  @ApiProperty() total!: number;
  @ApiProperty() page!: number;
  @ApiProperty() pageSize!: number;
}
