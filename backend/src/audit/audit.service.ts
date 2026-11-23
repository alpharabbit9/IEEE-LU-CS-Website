import { Injectable } from '@nestjs/common';
import { PrismaService } from '../common/database/prisma.service.js';
import type { Prisma } from '../generated/prisma/client.js';
import type { AuditAction, AuditSystemSource } from './audit-actions.js';

/**
 * Who performed an audited action. Almost always a person, identified by their Supabase auth user
 * id. A system operation with no human behind it says so explicitly instead of borrowing someone's
 * identity (ADR 0005 §4).
 */
export type AuditActor =
  { readonly userId: string } | { readonly system: AuditSystemSource };

export interface AuditEntry {
  actor: AuditActor;
  action: AuditAction;
  entityType: string;
  /** Polymorphic: validated by the calling service, not by a foreign key (AGENTS.md §9). */
  entityId: string;
  before?: Prisma.InputJsonObject;
  after?: Prisma.InputJsonObject;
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
    const { actor } = entry;
    const isSystem = 'system' in actor;

    await client.auditLog.create({
      data: {
        // NULL only for a system operation; `source` then names it inside the payload.
        actorUserId: isSystem ? null : actor.userId,
        action: entry.action,
        entityType: entry.entityType,
        entityId: entry.entityId,
        beforeData: entry.before,
        afterData: isSystem
          ? { ...entry.after, source: actor.system }
          : entry.after,
        ipAddress: entry.ipAddress ?? null,
        userAgent: entry.userAgent ?? null,
      },
    });
  }
}
