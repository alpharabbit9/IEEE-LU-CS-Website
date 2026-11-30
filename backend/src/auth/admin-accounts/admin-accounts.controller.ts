import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { RequirePermission } from '../../access-control/decorators/require-permission.decorator.js';
import { ADMIN_MANAGE_PERMISSION } from '../../access-control/permission-codes.js';
import { ErrorResponseDto } from '../../common/errors/error-response.dto.js';
import { CurrentPrincipal } from '../decorators/current-principal.decorator.js';
import type { Principal } from '../principal.js';
import { AdminAccountsService } from './admin-accounts.service.js';
import {
  AccountParamsDto,
  AccountRoleParamsDto,
  AssignRoleDto,
  InviteAdminDto,
  ReplaceScopesDto,
} from './dto/account-access.dto.js';
import {
  AdminAccountDto,
  AdminAccountListDto,
} from './dto/admin-account.dto.js';
import { ListAdminAccountsQueryDto } from './dto/list-admin-accounts.query.js';

const error = (status: HttpStatus, description: string) =>
  ApiResponse({ status, type: ErrorResponseDto, description });

/** Every route here is Super Admin territory: `admin.manage` (prd.md §3.4, ADR 0008 §2). */
@ApiTags('admin: accounts')
@ApiBearerAuth()
@RequirePermission(ADMIN_MANAGE_PERMISSION)
@Controller('admin/accounts')
@error(HttpStatus.UNAUTHORIZED, 'UNAUTHENTICATED.')
@error(
  HttpStatus.FORBIDDEN,
  'INSUFFICIENT_PERMISSION — needs admin.manage (Super Admin).',
)
export class AdminAccountsController {
  constructor(private readonly accounts: AdminAccountsService) {}

  @Get()
  @ApiOperation({
    summary: 'List accounts with their roles and sections',
    description:
      'Every live member with an account. Accounts without an admin role are plain members.',
  })
  @ApiOkResponse({ type: AdminAccountListDto })
  @error(
    HttpStatus.BAD_REQUEST,
    'VALIDATION_ERROR — a query parameter is invalid.',
  )
  list(
    @Query() query: ListAdminAccountsQueryDto,
  ): Promise<AdminAccountListDto> {
    return this.accounts.list(query);
  }

  @Post()
  @ApiOperation({
    summary: 'Invite someone without an account as an admin',
    description:
      'Supabase emails an invitation; the member, MEMBER role, chosen admin role and sections are ' +
      'recorded in one transaction. If that fails, the invited auth user is deleted again.',
  })
  @ApiCreatedResponse({ type: AdminAccountDto })
  @error(HttpStatus.BAD_REQUEST, 'VALIDATION_ERROR.')
  @error(
    HttpStatus.CONFLICT,
    'EMAIL_ALREADY_REGISTERED — the address already has an account or member record.',
  )
  @error(
    HttpStatus.UNPROCESSABLE_ENTITY,
    'DEPARTMENT_ADMIN_SCOPE_REQUIRED, SCOPES_REQUIRE_DEPARTMENT_ADMIN, UNKNOWN_CONTENT_DOMAIN, ' +
      'or INVITE_NOT_SENT — Supabase would not email this address.',
  )
  @error(
    HttpStatus.TOO_MANY_REQUESTS,
    'RATE_LIMITED — the invitation email limit was reached.',
  )
  @error(HttpStatus.SERVICE_UNAVAILABLE, 'AUTH_PROVIDER_UNAVAILABLE.')
  invite(
    @CurrentPrincipal() principal: Principal,
    @Body() dto: InviteAdminDto,
  ): Promise<AdminAccountDto> {
    return this.accounts.invite(principal, dto);
  }

  @Post(':memberId/roles')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Give an account an admin role' })
  @ApiOkResponse({
    type: AdminAccountDto,
    description: 'The account as it now is.',
  })
  @error(HttpStatus.BAD_REQUEST, 'VALIDATION_ERROR.')
  @error(
    HttpStatus.NOT_FOUND,
    'NOT_FOUND — no live member with an account has this id.',
  )
  @error(HttpStatus.CONFLICT, 'ROLE_ALREADY_ASSIGNED.')
  @error(
    HttpStatus.UNPROCESSABLE_ENTITY,
    'DEPARTMENT_ADMIN_SCOPE_REQUIRED, SCOPES_REQUIRE_DEPARTMENT_ADMIN or UNKNOWN_CONTENT_DOMAIN.',
  )
  assignRole(
    @CurrentPrincipal() principal: Principal,
    @Param() { memberId }: AccountParamsDto,
    @Body() dto: AssignRoleDto,
  ): Promise<AdminAccountDto> {
    return this.accounts.assignRole(principal, memberId, dto);
  }

  @Delete(':memberId/roles/:roleCode')
  @ApiOperation({
    summary: 'Remove an admin role from an account',
    description:
      'Removing DEPARTMENT_ADMIN also removes its sections. The last Super Admin cannot be removed.',
  })
  @ApiOkResponse({
    type: AdminAccountDto,
    description: 'The account as it now is.',
  })
  @error(HttpStatus.BAD_REQUEST, 'VALIDATION_ERROR.')
  @error(HttpStatus.NOT_FOUND, 'NOT_FOUND or ROLE_NOT_ASSIGNED.')
  @error(HttpStatus.UNPROCESSABLE_ENTITY, 'LAST_SUPER_ADMIN.')
  removeRole(
    @CurrentPrincipal() principal: Principal,
    @Param() { memberId, roleCode }: AccountRoleParamsDto,
  ): Promise<AdminAccountDto> {
    return this.accounts.removeRole(principal, memberId, roleCode);
  }

  @Put(':memberId/scopes')
  @ApiOperation({ summary: "Replace a Department Admin's sections" })
  @ApiOkResponse({
    type: AdminAccountDto,
    description: 'The account as it now is.',
  })
  @error(HttpStatus.BAD_REQUEST, 'VALIDATION_ERROR.')
  @error(HttpStatus.NOT_FOUND, 'NOT_FOUND.')
  @error(
    HttpStatus.UNPROCESSABLE_ENTITY,
    'DEPARTMENT_ADMIN_SCOPE_REQUIRED, SCOPES_REQUIRE_DEPARTMENT_ADMIN or UNKNOWN_CONTENT_DOMAIN.',
  )
  replaceScopes(
    @CurrentPrincipal() principal: Principal,
    @Param() { memberId }: AccountParamsDto,
    @Body() dto: ReplaceScopesDto,
  ): Promise<AdminAccountDto> {
    return this.accounts.replaceScopes(principal, memberId, dto.scopes);
  }
}
