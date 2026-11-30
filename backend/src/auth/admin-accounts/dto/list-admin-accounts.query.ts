import { ApiPropertyOptional } from '@nestjs/swagger';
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
import { ADMIN_ROLES } from '../../../access-control/role-codes.js';
import {
  ACCOUNT_SORTS,
  type AccountSort,
} from '../../../members/account-directory.service.js';

/** `ADMINS` = any admin role, `MEMBERS` = no admin role, or one admin role code. */
export const ACCOUNT_ROLE_FILTERS = [
  'ALL',
  'ADMINS',
  'MEMBERS',
  ...ADMIN_ROLES,
];

export const MAX_PAGE_SIZE = 100;

/** Admin list conventions: search, filter, sort, offset pagination with a total (ADM-03). */
export class ListAdminAccountsQueryDto {
  @ApiPropertyOptional({ description: 'Part of a name or email address.' })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @MaxLength(100)
  search?: string;

  @ApiPropertyOptional({ enum: ACCOUNT_ROLE_FILTERS, default: 'ALL' })
  @IsOptional()
  @IsIn(ACCOUNT_ROLE_FILTERS)
  role: string = 'ALL';

  @ApiPropertyOptional({ enum: ACCOUNT_SORTS, default: 'newest' })
  @IsOptional()
  @IsIn(ACCOUNT_SORTS)
  sort: AccountSort = 'newest';

  @ApiPropertyOptional({ minimum: 1, default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page: number = 1;

  @ApiPropertyOptional({ minimum: 1, maximum: MAX_PAGE_SIZE, default: 20 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(MAX_PAGE_SIZE)
  pageSize: number = 20;
}
