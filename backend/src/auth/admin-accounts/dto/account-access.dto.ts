import { applyDecorators } from '@nestjs/common';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  ArrayMaxSize,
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
} from 'class-validator';
import { ADMIN_ROLES } from '../../../access-control/role-codes.js';

const DOMAIN_CODE = /^[A-Z_]{1,40}$/;

/** Shared shape of a section list; whether it fits the role is a service rule (ADR 0008 §4). */
const Scopes = () =>
  applyDecorators(
    IsArray(),
    ArrayMaxSize(20),
    ArrayUnique(),
    Matches(DOMAIN_CODE, {
      each: true,
      message: 'each section must be a content domain code such as GALLERY',
    }),
  );

const ROLE_DESCRIPTION =
  'DEPARTMENT_ADMIN, EXECUTIVE_ADMIN or SUPER_ADMIN. MEMBER is every account’s baseline and is not managed here.';

/** Invite someone without an account as an admin (`provisionAccount`, ADR 0008 §5). */
export class InviteAdminDto {
  @ApiProperty({ example: 'Ada Lovelace' })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().replace(/\s+/g, ' ') : value,
  )
  @IsString()
  @Length(2, 120)
  fullName!: string;

  @ApiProperty({ example: 'ada@example.com' })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsEmail()
  @MaxLength(254)
  email!: string;

  @ApiProperty({ enum: ADMIN_ROLES, description: ROLE_DESCRIPTION })
  @IsIn(ADMIN_ROLES)
  roleCode!: string;

  @ApiPropertyOptional({
    type: [String],
    example: ['GALLERY'],
    description: 'Required for, and only for, DEPARTMENT_ADMIN.',
  })
  @IsOptional()
  @Scopes()
  scopes?: string[];
}

/** Give an existing account one more admin role. */
export class AssignRoleDto {
  @ApiProperty({ enum: ADMIN_ROLES, description: ROLE_DESCRIPTION })
  @IsIn(ADMIN_ROLES)
  roleCode!: string;

  @ApiPropertyOptional({
    type: [String],
    example: ['EVENTS'],
    description: 'Required for, and only for, DEPARTMENT_ADMIN.',
  })
  @IsOptional()
  @Scopes()
  scopes?: string[];
}

/** Replace a Department Admin's sections. At least one is required (a service rule). */
export class ReplaceScopesDto {
  @ApiProperty({ type: [String], example: ['GALLERY', 'EVENTS'] })
  @Scopes()
  scopes!: string[];
}

export class AccountParamsDto {
  @ApiProperty({ format: 'uuid', description: 'The member id.' })
  @IsUUID()
  memberId!: string;
}

export class AccountRoleParamsDto extends AccountParamsDto {
  @ApiProperty({ enum: ADMIN_ROLES })
  @IsString()
  @IsIn(ADMIN_ROLES)
  roleCode!: string;
}
