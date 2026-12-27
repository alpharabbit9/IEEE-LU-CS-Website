import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsEmail,
  IsIn,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';
import { PageQueryDto } from '../../common/http/page-query.dto.js';
import {
  OptionalDate,
  OptionalText,
  trimToNull,
} from '../../common/validation/optional-fields.js';
import { LinksField, type MemberLinkDto } from './member-link.dto.js';

/** Statuses an admin can give. APPLICANT only comes from the application flow. */
export const SETTABLE_STATUSES = ['ACTIVE', 'INACTIVE', 'ALUMNI'] as const;
export type SettableStatus = (typeof SETTABLE_STATUSES)[number];

export const MEMBER_SORTS = [
  'name_asc',
  'name_desc',
  'newest',
  'oldest',
] as const;

export class ListMembersQueryDto extends PageQueryDto {
  @ApiPropertyOptional({ enum: [...SETTABLE_STATUSES, 'APPLICANT'] })
  @IsOptional()
  @IsIn([...SETTABLE_STATUSES, 'APPLICANT'])
  status?: string;

  @OptionalText(120, 'Exact department.')
  department?: string | null;

  @OptionalText(60, 'Exact batch.')
  batch?: string | null;

  @ApiPropertyOptional({
    enum: ['live', 'removed'],
    default: 'live',
    description: '`removed` lists members that can be restored (ADM-05).',
  })
  @IsOptional()
  @IsIn(['live', 'removed'])
  view: 'live' | 'removed' = 'live';

  @ApiPropertyOptional({ enum: MEMBER_SORTS, default: 'name_asc' })
  @IsOptional()
  @IsIn(MEMBER_SORTS)
  sort: (typeof MEMBER_SORTS)[number] = 'name_asc';
}

/** Everything about a member except their status, photo and privacy choices. */
class MemberDetailsDto {
  @ApiProperty({ minLength: 2, maxLength: 120 })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().replace(/\s+/g, ' ') : value,
  )
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  fullName!: string;

  @OptionalText(60)
  preferredName?: string | null;

  @ApiPropertyOptional({ type: String, format: 'email', nullable: true })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toLowerCase() || null : value,
  )
  @IsOptional()
  @IsEmail()
  @MaxLength(254)
  email?: string | null;

  @OptionalText(30)
  phone?: string | null;

  @OptionalText(40)
  studentId?: string | null;

  @OptionalText(40, 'IEEE membership number.')
  ieeeId?: string | null;

  @OptionalText(160)
  university?: string | null;

  @OptionalText(120)
  department?: string | null;

  @OptionalText(60)
  batch?: string | null;

  @OptionalText(20)
  section?: string | null;

  @OptionalText(60, 'For example “Student Member”.')
  ieeeMembershipStatus?: string | null;

  @OptionalText(60)
  ieeeCsMembershipStatus?: string | null;

  @OptionalText(1000)
  bio?: string | null;

  @OptionalDate('The day the person joined the chapter.')
  joiningDate?: string | null;

  @IsOptional()
  @LinksField()
  links?: MemberLinkDto[];
}

/** Only the fields sent are changed; null clears an optional one. The slug never changes. */
export class UpdateMemberDto extends PartialType(MemberDetailsDto) {}

export class ChangeStatusDto {
  @ApiProperty({ enum: SETTABLE_STATUSES })
  @IsIn(SETTABLE_STATUSES)
  status!: SettableStatus;

  @OptionalDate('Required for ALUMNI: when they became an alumnus or alumna.')
  alumniSince?: string | null;

  @ApiPropertyOptional({ type: String, nullable: true, maxLength: 300 })
  @Transform(trimToNull)
  @IsOptional()
  @IsString()
  @MaxLength(300)
  reason?: string | null;
}

export class CreateMemberDto extends MemberDetailsDto {
  @ApiProperty({ enum: SETTABLE_STATUSES })
  @IsIn(SETTABLE_STATUSES)
  status!: SettableStatus;

  @OptionalDate('Required for ALUMNI.')
  alumniSince?: string | null;
}
