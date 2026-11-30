import { Injectable } from '@nestjs/common';
import { AuditAction, AuditEntityType } from '../audit/audit-actions.js';
import { type AuditActor, AuditService } from '../audit/audit.service.js';
import { PrismaService } from '../common/database/prisma.service.js';
import { Prisma } from '../generated/prisma/client.js';
import {
  RoleAlreadyAssignedException,
  RoleNotAssignedException,
} from './access-control.errors.js';
import type { RoleCode } from './role-codes.js';

export interface AssignRoleInput {
  userId: string;
  roleCode: RoleCode;
  /** The administrator who assigned it; NULL when nobody did (self-registration, bootstrap). */
  assignedBy: string | null;
  actor: AuditActor;
}

export interface RemoveRoleInput {
  userId: string;
  roleCode: RoleCode;
  actor: AuditActor;
}

/**
 * Serialises every change that removes SUPER_ADMIN, so two removals cannot both pass the "is
 * another Super Admin left?" check (ADR 0008 §4). Transaction-scoped: released on commit/rollback.
 */
const SUPER_ADMIN_ROLES_LOCK = 'ieee-lu-cs:super-admin-roles';

/** Writes `user_roles` with its audit rows. Access control owns the table (AGENTS.md §6). */
@Injectable()
export class RoleAssignmentService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  /** Runs inside the caller's transaction, so the role lands together with the change behind it. */
  async assign(
    tx: Prisma.TransactionClient,
    input: AssignRoleInput,
  ): Promise<void> {
    const role = await this.findRole(tx, input.roleCode);
    try {
      await tx.userRole.create({
        data: {
          userId: input.userId,
          roleId: role.id,
          assignedBy: input.assignedBy,
        },
      });
    } catch (error) {
      if (isPrimaryKeyViolation(error))
        throw new RoleAlreadyAssignedException();
      throw error;
    }
    await this.audit.record(
      {
        actor: input.actor,
        action: AuditAction.ROLE_ASSIGN,
        entityType: AuditEntityType.USER_ROLE,
        entityId: `${input.userId}:${role.id}`,
        after: { userId: input.userId, role: input.roleCode },
      },
      tx,
    );
  }

  /** Deletes one assignment with its `ROLE_REMOVE` row; 404 when the user does not hold it. */
  async remove(
    tx: Prisma.TransactionClient,
    input: RemoveRoleInput,
  ): Promise<void> {
    const role = await this.findRole(tx, input.roleCode);
    const { count } = await tx.userRole.deleteMany({
      where: { userId: input.userId, roleId: role.id },
    });
    if (count === 0) throw new RoleNotAssignedException();
    await this.audit.record(
      {
        actor: input.actor,
        action: AuditAction.ROLE_REMOVE,
        entityType: AuditEntityType.USER_ROLE,
        entityId: `${input.userId}:${role.id}`,
        before: { userId: input.userId, role: input.roleCode },
      },
      tx,
    );
  }

  /** Take before counting Super Admins in a transaction that may remove one. */
  async lockSuperAdminRoles(tx: Prisma.TransactionClient): Promise<void> {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${SUPER_ADMIN_ROLES_LOCK}))`;
  }

  /** Role codes per auth user id; users without roles are absent from the map. */
  async rolesByUser(
    userIds: readonly string[],
    client: Prisma.TransactionClient = this.prisma,
  ): Promise<Map<string, string[]>> {
    const rows = await client.userRole.findMany({
      where: { userId: { in: [...userIds] } },
      select: { userId: true, role: { select: { code: true } } },
      orderBy: { role: { code: 'asc' } },
    });
    const byUser = new Map<string, string[]>();
    for (const { userId, role } of rows) {
      byUser.set(userId, [...(byUser.get(userId) ?? []), role.code]);
    }
    return byUser;
  }

  /** Auth user ids holding at least one of the roles. */
  async userIdsWithRoles(
    roleCodes: readonly string[],
    client: Prisma.TransactionClient = this.prisma,
  ): Promise<string[]> {
    const rows = await client.userRole.findMany({
      where: { role: { code: { in: [...roleCodes] } } },
      select: { userId: true },
      distinct: ['userId'],
    });
    return rows.map(({ userId }) => userId);
  }

  private findRole(tx: Prisma.TransactionClient, code: RoleCode) {
    return tx.role.findUniqueOrThrow({ where: { code }, select: { id: true } });
  }
}

function isPrimaryKeyViolation(error: unknown): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === 'P2002'
  );
}
