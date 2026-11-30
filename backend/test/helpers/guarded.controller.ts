import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { ArrayMaxSize, IsArray, IsString } from 'class-validator';
import { AdminManagementPolicy } from '../../src/access-control/admin-management.policy.js';
import { RequirePermission } from '../../src/access-control/decorators/require-permission.decorator.js';
import { ScopeService } from '../../src/access-control/scope.service.js';
import { CurrentPrincipal } from '../../src/auth/decorators/current-principal.decorator.js';
import { Public } from '../../src/auth/decorators/public.decorator.js';
import type { Principal } from '../../src/auth/principal.js';

export class ManageTargetDto {
  @IsArray()
  @ArrayMaxSize(10)
  @IsString({ each: true })
  targetRoles!: string[];
}

/**
 * Test-only guarded routes (plan.md Phase 03: "The guarded test routes live in `backend/test/`
 * only and are not shipped"). Phase 03 ships no permission-guarded endpoint of its own, so these
 * stand in for the real ones later phases will add, and exercise the guards, the scope service and
 * the admin-management policy through the full HTTP pipeline.
 */
@Controller('guarded')
export class GuardedController {
  constructor(
    private readonly scope: ScopeService,
    private readonly adminPolicy: AdminManagementPolicy,
  ) {}

  /** Authentication only: no permission required. */
  @Get('authenticated')
  authenticated(@CurrentPrincipal() principal: Principal): {
    userId: string;
    roles: readonly string[];
  } {
    return { userId: principal.userId, roles: principal.roles };
  }

  /** Stands in for the dashboard: a Member must not reach it (Architecture.md §82). */
  @Get('dashboard')
  @RequirePermission('dashboard.access')
  dashboard(): { ok: true } {
    return { ok: true };
  }

  /** Permission *and* content-domain scope, the Department Admin rule (ROLE-02). */
  @Get('domain/:domain')
  @RequirePermission('event.update')
  domain(
    @Param('domain') domain: string,
    @CurrentPrincipal() principal: Principal,
  ): { ok: true } {
    this.scope.assertWithinScope(principal, domain);
    return { ok: true };
  }

  /** Managing another account, where the target's roles decide who may act. */
  @Post('manage')
  @RequirePermission('member.update')
  manage(
    @Body() body: ManageTargetDto,
    @CurrentPrincipal() principal: Principal,
  ): { ok: true } {
    this.adminPolicy.assertCanManage(principal, { roles: body.targetRoles });
    return { ok: true };
  }

  @Public()
  @Get('open')
  open(): { ok: true } {
    return { ok: true };
  }
}
