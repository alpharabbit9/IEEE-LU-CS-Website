import { StatisticsSignal } from '../statistics/statistics-signal.js';
import { isDeepStrictEqual } from 'node:util';
import { Injectable } from '@nestjs/common';
import { AuditAction, AuditEntityType } from '../audit/audit-actions.js';
import { AuditService } from '../audit/audit.service.js';
import type { Principal } from '../auth/principal.js';
import {
  MULTI_STEP_TRANSACTION_TIMEOUT_MS,
  PrismaService,
} from '../common/database/prisma.service.js';
import type { Prisma } from '../generated/prisma/client.js';
import {
  type EventRecord,
  eventSnapshot,
  RECORD_INCLUDE,
} from './event-record.js';
import { EventVenueRequiredException, eventNotFound } from './events.errors.js';

export type Tx = Prisma.TransactionClient;

/**
 * The one way an existing event changes: lock the row, work, check the result, audit what differs.
 * Two admins editing together therefore take turns instead of overwriting each other half-way.
 */
@Injectable()
export class EventChangesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly statistics: StatisticsSignal,
  ) {}

  /**
   * @param work gets the live, locked event. Which event fields changed is read back afterwards.
   * @param action an action other than UPDATE is always recorded.
   */
  change(
    principal: Principal,
    id: string,
    work: (tx: Tx, before: EventRecord) => Promise<unknown>,
    action: AuditAction = AuditAction.UPDATE,
  ): Promise<EventRecord> {
    return this.transaction(async (tx) => {
      const before = await this.lock(tx, id);
      if (before.deletedAt) throw eventNotFound();
      await work(tx, before);
      const after = await read(tx, id);
      assertPublishable(after);
      const [old, now] = [eventSnapshot(before), eventSnapshot(after)];
      if (action !== AuditAction.UPDATE) {
        await this.record(tx, principal, action, after, {});
      } else if (!isDeepStrictEqual(old, now)) {
        const changed = Object.keys(now).filter(
          (field) => !isDeepStrictEqual(old[field], now[field]),
        );
        const pick = (from: typeof old) =>
          Object.fromEntries(changed.map((field) => [field, from[field]]));
        await this.record(tx, principal, action, after, {
          before: pick(old),
          after: pick(now),
        });
      } else {
        return after;
      }
      return tx.event.update({
        where: { id },
        data: { updatedBy: principal.userId },
        include: RECORD_INCLUDE,
      });
    });
  }

  async transaction<T>(work: (tx: Tx) => Promise<T>): Promise<T> {
    const result = await this.prisma.$transaction(work, {
      timeout: MULTI_STEP_TRANSACTION_TIMEOUT_MS,
    });
    this.statistics.invalidate();
    return result;
  }

  /** The event, archived or not, held until the transaction ends. */
  async lock(tx: Tx, id: string): Promise<EventRecord> {
    const rows = await tx.$queryRaw<
      unknown[]
    >`SELECT id FROM events WHERE id = ${id}::uuid FOR UPDATE`;
    if (rows.length === 0) throw eventNotFound();
    return read(tx, id);
  }

  record(
    tx: Tx,
    principal: Principal,
    action: AuditAction,
    event: { id: string; title: string },
    data: { before?: object; after?: object },
  ): Promise<void> {
    return this.audit.record(
      {
        actor: { userId: principal.userId },
        action,
        entityType: AuditEntityType.EVENT,
        entityId: event.id,
        ...(data.before && { before: data.before as Prisma.InputJsonObject }),
        after: { ...data.after, subject: event.title },
      },
      tx,
    );
  }
}

const read = (tx: Tx, id: string): Promise<EventRecord> =>
  tx.event.findUniqueOrThrow({ where: { id }, include: RECORD_INCLUDE });

function assertPublishable(event: EventRecord): void {
  if (event.publishedAt && !event.isOnline && !event.venue) {
    throw new EventVenueRequiredException();
  }
}
