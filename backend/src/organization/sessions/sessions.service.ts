import { Injectable } from '@nestjs/common';
import { AuditEntityType } from '../../audit/audit-actions.js';
import type { Principal } from '../../auth/principal.js';
import { fromDateText, toDateText } from '../../common/dates.js';
import { invalidField } from '../../common/errors/app-exceptions.js';
import type { Session } from '../../generated/prisma/client.js';
import {
  OrganizationChangesService,
  type Tx,
} from '../organization-changes.service.js';
import type { SaveSessionDto } from '../organization.dto.js';
import {
  organizationNotFound,
  OrganizationItemExistsException,
  OrganizationItemInUseException,
} from '../organization.errors.js';

/** Committee years. The name, which is also the address, follows from the dates (ADR 0026 §2). */
@Injectable()
export class SessionsService {
  constructor(private readonly changes: OrganizationChangesService) {}

  async create(principal: Principal, dto: SaveSessionDto): Promise<void> {
    await this.changes.run(async (tx) => {
      const data = fromInput(dto);
      await assertNameFree(tx, data.name);
      const row = await tx.session.create({ data });
      await this.record(tx, principal, null, row);
    });
  }

  async update(
    principal: Principal,
    id: string,
    dto: SaveSessionDto,
  ): Promise<void> {
    await this.changes.run(async (tx) => {
      const before = await find(tx, id);
      const data = fromInput(dto);
      await assertNameFree(tx, data.name, id);
      const row = await tx.session.update({ where: { id }, data });
      await this.record(tx, principal, before, row);
    });
  }

  /** The one before stops being current in the same step. Its positions stay open until ended. */
  async makeCurrent(principal: Principal, id: string): Promise<void> {
    await this.changes.run(async (tx) => {
      const next = await find(tx, id);
      if (next.isCurrent) return;
      const old = await tx.session.findFirst({ where: { isCurrent: true } });
      if (old) {
        const row = await tx.session.update({
          where: { id: old.id },
          data: { isCurrent: false },
        });
        await this.record(tx, principal, old, row);
      }
      const row = await tx.session.update({
        where: { id },
        data: { isCurrent: true },
      });
      await this.record(tx, principal, next, row);
    });
  }

  async remove(principal: Principal, id: string): Promise<void> {
    await this.changes.run(async (tx) => {
      const row = await find(tx, id);
      if ((await tx.position.count({ where: { sessionId: id } })) > 0) {
        throw new OrganizationItemInUseException();
      }
      await tx.session.delete({ where: { id } });
      await this.record(tx, principal, row, null);
    });
  }

  private record(
    tx: Tx,
    principal: Principal,
    before: Session | null,
    after: Session | null,
  ): Promise<void> {
    const { id, name } = (after ?? before)!;
    return this.changes.record(
      tx,
      principal,
      AuditEntityType.SESSION,
      { id, subject: name },
      before && snapshot(before),
      after && snapshot(after),
    );
  }
}

async function find(tx: Tx, id: string): Promise<Session> {
  const row = await tx.session.findUnique({ where: { id } });
  if (!row) throw organizationNotFound('session');
  return row;
}

function fromInput({ startDate, endDate }: SaveSessionDto) {
  if (endDate < startDate) {
    throw invalidField('endDate', 'The last day must be after the first day.');
  }
  const [startYear, endYear] = [startDate, endDate].map((date) =>
    Number(date.slice(0, 4)),
  );
  return {
    name: startYear === endYear ? `${startYear}` : `${startYear}-${endYear}`,
    startYear,
    endYear,
    startDate: fromDateText(startDate),
    endDate: fromDateText(endDate),
  };
}

async function assertNameFree(tx: Tx, name: string, exceptId?: string) {
  const other = await tx.session.findUnique({ where: { name } });
  if (other && other.id !== exceptId) {
    throw new OrganizationItemExistsException();
  }
}

const snapshot = (row: Session) => ({
  name: row.name,
  startDate: toDateText(row.startDate),
  endDate: toDateText(row.endDate),
  isCurrent: row.isCurrent,
});
