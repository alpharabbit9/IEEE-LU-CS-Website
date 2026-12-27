import { Injectable } from '@nestjs/common';
import { AuditAction, type AuditEntityType } from '../audit/audit-actions.js';
import { AuditService } from '../audit/audit.service.js';
import type { Principal } from '../auth/principal.js';
import {
  MULTI_STEP_TRANSACTION_TIMEOUT_MS,
  PrismaService,
} from '../common/database/prisma.service.js';
import { Prisma } from '../generated/prisma/client.js';

export type Tx = Prisma.TransactionClient;
type Fields = Record<string, string | number | boolean | null>;

/**
 * Every change to the committee takes its turn: order, names and the current session all depend on
 * other rows, and one or two people edit them.
 */
@Injectable()
export class OrganizationChangesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  run<T>(work: (tx: Tx) => Promise<T>): Promise<T> {
    return this.prisma.$transaction(
      async (tx) => {
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('organization'))`;
        return work(tx);
      },
      { timeout: MULTI_STEP_TRANSACTION_TIMEOUT_MS },
    );
  }

  /** Writes down what differs between two states of a record; nothing when they are equal. */
  async record(
    tx: Tx,
    principal: Principal,
    entityType: AuditEntityType,
    row: { id: string; subject: string },
    before: Fields | null,
    after: Fields | null,
  ): Promise<void> {
    const keys = Object.keys(after ?? before ?? {}).filter(
      (key) => before?.[key] !== after?.[key],
    );
    if (keys.length === 0) return;
    const pick = (from: Fields | null) =>
      from && Object.fromEntries(keys.map((key) => [key, from[key]]));
    const old = pick(before);
    await this.audit.record(
      {
        actor: { userId: principal.userId },
        action: !before
          ? AuditAction.CREATE
          : after
            ? AuditAction.UPDATE
            : AuditAction.DELETE,
        entityType,
        entityId: row.id,
        ...(old && { before: old }),
        after: { ...pick(after), subject: row.subject },
      },
      tx,
    );
  }
}

export function isDuplicate(error: unknown): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === 'P2002'
  );
}
