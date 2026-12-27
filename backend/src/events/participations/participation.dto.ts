import { applyDecorators } from '@nestjs/common';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsEmail,
  IsIn,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  Matches,
  MaxLength,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import { PageQueryDto } from '../../common/http/page-query.dto.js';
import { trimToNull } from '../../common/validation/optional-fields.js';

const nullable = { type: String, nullable: true } as const;
/** One request confirms at most this many people; a large event takes a few of them. */
export const MAX_PEOPLE = 200;

const RoleCode = () =>
  applyDecorators(
    ApiProperty({ example: 'PARTICIPANT', description: 'EVT-19.' }),
    Matches(/^[A-Z_]{1,40}$/, { message: 'Choose a role.' }),
  );

const Ids = () =>
  applyDecorators(
    ApiProperty({ type: [String], format: 'uuid', maxItems: MAX_PEOPLE }),
    IsArray(),
    ArrayMinSize(1),
    ArrayMaxSize(MAX_PEOPLE),
    ArrayUnique(),
    IsUUID('all', { each: true }),
  );

/** A member by id, or someone else by name (EVT-23). */
export class PersonDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  memberId?: string;

  @ApiPropertyOptional({ description: 'Needed without `memberId`.' })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : value,
  )
  @ValidateIf(
    ({ memberId, name }: PersonDto) => !memberId || name !== undefined,
  )
  @IsString()
  @Length(2, 120)
  name?: string;

  @ApiPropertyOptional(nullable)
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toLowerCase() || null : value,
  )
  @IsOptional()
  @IsEmail()
  @MaxLength(254)
  email?: string | null;
}

export class AddParticipationsDto {
  @RoleCode()
  role!: string;

  @ApiProperty({ type: [PersonDto], maxItems: MAX_PEOPLE })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(MAX_PEOPLE)
  @ValidateNested({ each: true })
  @Type(() => PersonDto)
  people!: PersonDto[];
}

export class ConfirmRegistrationsDto {
  @RoleCode()
  role!: string;

  @Ids()
  registrationIds!: string[];
}

export class ChangeParticipationRoleDto {
  @RoleCode()
  role!: string;

  @Ids()
  participationIds!: string[];
}

export class ParticipationsQueryDto extends PageQueryDto {
  @ApiPropertyOptional({ example: 'PARTICIPANT' })
  @Transform(trimToNull)
  @IsOptional()
  @Matches(/^[A-Z_]{1,40}$/)
  role?: string | null;

  @ApiPropertyOptional({ enum: ['name', 'newest'], default: 'name' })
  @IsOptional()
  @IsIn(['name', 'newest'])
  sort: 'name' | 'newest' = 'name';
}

export class ParticipationRoleDto {
  @ApiProperty() code!: string;
  @ApiProperty() name!: string;
}

export class ParticipationRowDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty({ ...nullable, description: 'Null for someone external.' })
  memberId!: string | null;
  @ApiProperty() name!: string;
  @ApiProperty({
    ...nullable,
    description: 'Of an external person; a member’s address stays private.',
  })
  email!: string | null;
  @ApiProperty({ type: ParticipationRoleDto }) role!: ParticipationRoleDto;
  @ApiProperty({ format: 'date-time' }) confirmedAt!: string;
}

export class ParticipationListDto {
  @ApiProperty({ type: [ParticipationRowDto] }) items!: ParticipationRowDto[];
  @ApiProperty() total!: number;
  @ApiProperty() page!: number;
  @ApiProperty() pageSize!: number;
}

export class ParticipationResultDto {
  @ApiProperty() added!: number;
  @ApiProperty({ description: 'Already had this role at the event.' })
  skipped!: number;
}

/** An event on the profile of a member (MEM-10). */
export class PublicParticipationDto {
  @ApiProperty({ description: 'Of the event.' }) slug!: string;
  @ApiProperty() title!: string;
  @ApiProperty({ format: 'date-time' }) startAt!: string;
  @ApiProperty({ type: [ParticipationRoleDto], description: 'In order.' })
  roles!: ParticipationRoleDto[];
}

export class PublicParticipantDto {
  @ApiProperty() slug!: string;
  @ApiProperty() fullName!: string;
  @ApiProperty(nullable) photoUrl!: string | null;
  @ApiProperty({ type: [ParticipationRoleDto], description: 'In order.' })
  roles!: ParticipationRoleDto[];
}
