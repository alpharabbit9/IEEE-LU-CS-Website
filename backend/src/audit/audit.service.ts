import { Injectable } from '@nestjs/common';
import { PrismaService } from '../common/database/prisma.service.js';
import type { Prisma } from '../generated/prisma/client.js';
import type { AuditAction } from './audit-actions.js';

export interface AuditEntry {
  /** Supabase auth user id of whoever performed the action. */
  actorUserId: string;
  action: AuditAction;
  entityType: string;
  /** Polymorphic: validated by the calling service, not by a foreign key (AGENTS.md §9). */
  entityId: string;
  before?: Prisma.InputJsonValue;
  after?: Prisma.InputJsonValue;
  ipAddress?: string | null;
  userAgent?: string | null;
}

/**
 * The one way to write `audit_logs` (ROLE-03). Append-only by design: this service offers no
 * update and no delete, and the table has no `updated_at` or `deleted_at` (schema.md §23).
 */
@Injectable()
export class AuditService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * @param tx pass the transaction client when the audit row must land with the change it
   *   describes, so a rolled-back change leaves no audit trail of something that never happened.
   */
  async record(
    entry: AuditEntry,
    tx?: Prisma.TransactionClient,
  ): Promise<void> {
    const client = tx ?? this.prisma;
    await client.auditLog.create({
      data: {
        actorUserId: entry.actorUserId,
        action: entry.action,
        entityType: entry.entityType,
        entityId: entry.entityId,
        beforeData: entry.before,
        afterData: entry.after,
        ipAddress: entry.ipAddress ?? null,
        userAgent: entry.userAgent ?? null,
      },
    });
  }
}
