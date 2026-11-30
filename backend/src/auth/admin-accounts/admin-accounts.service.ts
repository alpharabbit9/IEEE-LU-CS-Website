import { Injectable, NotFoundException } from '@nestjs/common';
import {
  LastSuperAdminException,
  ScopesRequireDepartmentAdminException,
} from '../../access-control/access-control.errors.js';
import { AdminManagementPolicy } from '../../access-control/admin-management.policy.js';
import { assertScopesFitRole } from '../../access-control/admin-role-rules.js';
import { AdminScopeService } from '../../access-control/admin-scope.service.js';
import { RoleAssignmentService } from '../../access-control/role-assignment.service.js';
import { ADMIN_ROLES, RoleCode } from '../../access-control/role-codes.js';
import {
  MULTI_STEP_TRANSACTION_TIMEOUT_MS,
  PrismaService,
} from '../../common/database/prisma.service.js';
import { ErrorCode } from '../../common/errors/error-codes.js';
import type { Prisma } from '../../generated/prisma/client.js';
import {
  type AccountRecord,
  AccountDirectoryService,
  type ListAccountsQuery,
} from '../../members/account-directory.service.js';
import type { Principal } from '../principal.js';
import { AccountProvisioningService } from '../provisioning/account-provisioning.service.js';
import type {
  AdminAccountDto,
  AdminAccountListDto,
} from './dto/admin-account.dto.js';
import type {
  AssignRoleDto,
  InviteAdminDto,
} from './dto/account-access.dto.js';
import type { ListAdminAccountsQueryDto } from './dto/list-admin-accounts.query.js';

/**
 * Admin accounts & role assignment (plan.md Phase 06, ADR 0008). The routes require
 * `admin.manage`; the policy check here repeats "only a Super Admin manages admin roles" so the
 * rule holds even if that permission were ever mapped to another role (ADR 0005 §7).
 */
@Injectable()
export class AdminAccountsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly directory: AccountDirectoryService,
    private readonly roles: RoleAssignmentService,
    private readonly scopes: AdminScopeService,
    private readonly policy: AdminManagementPolicy,
    private readonly provisioning: AccountProvisioningService,
  ) {}

  async list(query: ListAdminAccountsQueryDto): Promise<AdminAccountListDto> {
    const { items, total } = await this.directory.list({
      search: query.search,
      ...(await this.roleFilter(query.role)),
      sort: query.sort,
      skip: (query.page - 1) * query.pageSize,
      take: query.pageSize,
    });
    return {
      items: await this.withAccess(items),
      total,
      page: query.page,
      pageSize: query.pageSize,
    };
  }

  async get(memberId: string): Promise<AdminAccountDto> {
    const [account] = await this.withAccess([
      await this.requireAccount(memberId),
    ]);
    return account;
  }

  async invite(
    actor: Principal,
    dto: InviteAdminDto,
  ): Promise<AdminAccountDto> {
    this.policy.assertCanManage(actor, { roles: [dto.roleCode] });
    const { memberId } = await this.provisioning.provisionAccount({
      fullName: dto.fullName,
      email: dto.email,
      roleCode: dto.roleCode as RoleCode,
      scopes: dto.scopes ?? [],
      invitedBy: actor.userId,
    });
    return this.get(memberId);
  }

  async assignRole(
    actor: Principal,
    memberId: string,
    dto: AssignRoleDto,
  ): Promise<AdminAccountDto> {
    const account = await this.requireAccount(memberId);
    const held = await this.rolesOf(account.userId);
    this.policy.assertCanManage(actor, { roles: [...held, dto.roleCode] });
    const scopes = dto.scopes ?? [];
    assertScopesFitRole(dto.roleCode, scopes);
    await this.scopes.assertKnownDomains(scopes);

    await this.inTransaction(async (tx) => {
      const audit = { userId: actor.userId };
      await this.roles.assign(tx, {
        userId: account.userId,
        roleCode: dto.roleCode as RoleCode,
        assignedBy: actor.userId,
        actor: audit,
      });
      if (dto.roleCode === RoleCode.DEPARTMENT_ADMIN) {
        await this.scopes.replace(tx, {
          userId: account.userId,
          domainCodes: scopes,
          actor: audit,
        });
      }
    });
    return this.get(memberId);
  }

  async removeRole(
    actor: Principal,
    memberId: string,
    roleCode: string,
  ): Promise<AdminAccountDto> {
    const account = await this.requireAccount(memberId);
    this.policy.assertCanManage(actor, {
      roles: await this.rolesOf(account.userId),
    });

    await this.inTransaction(async (tx) => {
      const audit = { userId: actor.userId };
      if (roleCode === RoleCode.SUPER_ADMIN) {
        await this.assertAnotherSuperAdminRemains(tx, account.userId);
      }
      await this.roles.remove(tx, {
        userId: account.userId,
        roleCode: roleCode as RoleCode,
        actor: audit,
      });
      // Sections belong to the Department Admin role and go with it (ADR 0008 §4).
      if (roleCode === RoleCode.DEPARTMENT_ADMIN) {
        await this.scopes.replace(tx, {
          userId: account.userId,
          domainCodes: [],
          actor: audit,
        });
      }
    });
    return this.get(memberId);
  }

  async replaceScopes(
    actor: Principal,
    memberId: string,
    scopes: readonly string[],
  ): Promise<AdminAccountDto> {
    const account = await this.requireAccount(memberId);
    this.policy.assertCanManage(actor, {
      roles: await this.rolesOf(account.userId),
    });
    assertScopesFitRole(RoleCode.DEPARTMENT_ADMIN, scopes);

    await this.inTransaction(async (tx) => {
      // Checked inside the transaction to keep the window against a concurrent removal small;
      // stray scopes without the role would grant nothing anyway (ScopeService, ADR 0005 §6).
      const held = await this.rolesOf(account.userId, tx);
      if (!held.includes(RoleCode.DEPARTMENT_ADMIN)) {
        throw new ScopesRequireDepartmentAdminException();
      }
      await this.scopes.replace(tx, {
        userId: account.userId,
        domainCodes: scopes,
        actor: { userId: actor.userId },
      });
    });
    return this.get(memberId);
  }

  /**
   * Under the Super Admin lock, so two Super Admins removing each other cannot both pass. Only
   * live members count: a soft-deleted member cannot sign in (ADR 0005 §8).
   */
  private async assertAnotherSuperAdminRemains(
    tx: Prisma.TransactionClient,
    userId: string,
  ): Promise<void> {
    await this.roles.lockSuperAdminRoles(tx);
    const holders = await this.roles.userIdsWithRoles(
      [RoleCode.SUPER_ADMIN],
      tx,
    );
    const others = holders.filter((holder) => holder !== userId);
    const live = await this.directory.liveUserIds(others, tx);
    if (live.length === 0) throw new LastSuperAdminException();
  }

  private async roleFilter(
    role: string,
  ): Promise<Pick<ListAccountsQuery, 'onlyUserIds' | 'exceptUserIds'>> {
    switch (role) {
      case 'ALL':
        return {};
      case 'ADMINS':
        return { onlyUserIds: await this.roles.userIdsWithRoles(ADMIN_ROLES) };
      case 'MEMBERS':
        return {
          exceptUserIds: await this.roles.userIdsWithRoles(ADMIN_ROLES),
        };
      default:
        return { onlyUserIds: await this.roles.userIdsWithRoles([role]) };
    }
  }

  private async rolesOf(
    userId: string,
    client?: Prisma.TransactionClient,
  ): Promise<string[]> {
    return (await this.roles.rolesByUser([userId], client)).get(userId) ?? [];
  }

  private async requireAccount(memberId: string): Promise<AccountRecord> {
    const account = await this.directory.findByMemberId(memberId);
    if (!account) {
      throw new NotFoundException({
        message: 'No account was found for this member.',
        code: ErrorCode.NOT_FOUND,
      });
    }
    return account;
  }

  private async withAccess(
    records: readonly AccountRecord[],
  ): Promise<AdminAccountDto[]> {
    const userIds = records.map(({ userId }) => userId);
    const [roles, scopes] = await Promise.all([
      this.roles.rolesByUser(userIds),
      this.scopes.scopesByUser(userIds),
    ]);
    return records.map((record) => ({
      id: record.memberId,
      slug: record.slug,
      fullName: record.fullName,
      email: record.email,
      membershipStatus: record.membershipStatus,
      roles: roles.get(record.userId) ?? [],
      scopes: scopes.get(record.userId) ?? [],
      createdAt: record.createdAt.toISOString(),
    }));
  }

  private inTransaction(
    work: (tx: Prisma.TransactionClient) => Promise<void>,
  ): Promise<void> {
    return this.prisma.$transaction(work, {
      timeout: MULTI_STEP_TRANSACTION_TIMEOUT_MS,
    });
  }
}
