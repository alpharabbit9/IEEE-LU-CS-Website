import { Injectable } from '@nestjs/common';
import { AuditEntityType } from '../../audit/audit-actions.js';
import type { Principal } from '../../auth/principal.js';
import { Clock } from '../../common/clock.js';
import { PrismaService } from '../../common/database/prisma.service.js';
import { chapterToday, fromDateText, toDateText } from '../../common/dates.js';
import { invalidField } from '../../common/errors/app-exceptions.js';
import type { Prisma } from '../../generated/prisma/client.js';
import { MemberLookupService } from '../../members/member-lookup.service.js';
import {
  isDuplicate,
  OrganizationChangesService,
  type Tx,
} from '../organization-changes.service.js';
import type {
  AdminPositionDto,
  PositionListDto,
  PositionsQueryDto,
  SavePositionDto,
} from '../organization.dto.js';
import {
  organizationNotFound,
  PositionAlreadyEndedException,
  PositionExistsException,
} from '../organization.errors.js';

const NAMED = { select: { id: true, name: true } } as const;
const INCLUDE = {
  member: { select: { id: true, fullName: true } },
  title: NAMED,
  team: NAMED,
  session: NAMED,
} satisfies Prisma.PositionInclude;
type Row = Prisma.PositionGetPayload<{ include: typeof INCLUDE }>;

/** Who held which position, and when (MEM-15, MEM-17, MEM-18). There is no way to delete one. */
@Injectable()
export class PositionsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly changes: OrganizationChangesService,
    private readonly members: MemberLookupService,
    private readonly clock: Clock,
  ) {}

  async list(query: PositionsQueryDto): Promise<PositionListDto> {
    const where: Prisma.PositionWhereInput = {
      sessionId: query.sessionId,
      memberId: query.memberId,
      ...(query.state && {
        endDate: query.state === 'open' ? null : { not: null },
      }),
      ...(query.search && {
        member: { fullName: { contains: query.search, mode: 'insensitive' } },
      }),
    };
    const [rows, total] = await Promise.all([
      this.prisma.position.findMany({
        where,
        include: INCLUDE,
        orderBy: [
          { session: { startDate: 'desc' } },
          { title: { displayOrder: 'asc' } },
          { member: { fullName: 'asc' } },
          { id: 'asc' },
        ],
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
      }),
      this.prisma.position.count({ where }),
    ]);
    return {
      items: rows.map(toDto),
      total,
      page: query.page,
      pageSize: query.pageSize,
    };
  }

  /** `id` is null for a new one. */
  async save(
    principal: Principal,
    id: string | null,
    dto: SavePositionDto,
  ): Promise<AdminPositionDto> {
    this.assertDates(dto.startDate, dto.endDate ?? null);
    try {
      return await this.changes.run(async (tx) => {
        const before = id ? await find(tx, id) : null;
        await this.assertChoices(tx, dto, before);
        const data = {
          memberId: dto.memberId,
          positionTitleId: dto.titleId,
          teamId: dto.teamId ?? null,
          sessionId: dto.sessionId,
          startDate: fromDateText(dto.startDate),
          endDate: dto.endDate ? fromDateText(dto.endDate) : null,
          description: dto.description ?? null,
          responsibilities: dto.responsibilities ?? null,
        };
        const row = id
          ? await tx.position.update({ where: { id }, data, include: INCLUDE })
          : await tx.position.create({ data, include: INCLUDE });
        await this.record(tx, principal, before, row);
        return toDto(row);
      });
    } catch (error) {
      if (isDuplicate(error)) throw new PositionExistsException();
      throw error;
    }
  }

  async end(
    principal: Principal,
    id: string,
    endDate: string,
  ): Promise<AdminPositionDto> {
    return this.changes.run(async (tx) => {
      const before = await find(tx, id);
      if (before.endDate) throw new PositionAlreadyEndedException();
      this.assertDates(toDateText(before.startDate)!, endDate);
      return toDto(await this.finish(tx, principal, before, endDate));
    });
  }

  /** A handover: every open position of a session ends on one day, or none does. */
  async endSession(
    principal: Principal,
    sessionId: string,
    endDate: string,
  ): Promise<number> {
    return this.changes.run(async (tx) => {
      const session = await tx.session.findUnique({ where: { id: sessionId } });
      if (!session) throw organizationNotFound('session');
      const open = await tx.position.findMany({
        where: { sessionId, endDate: null },
        include: INCLUDE,
      });
      for (const row of open) {
        this.assertDates(toDateText(row.startDate)!, endDate);
        await this.finish(tx, principal, row, endDate);
      }
      return open.length;
    });
  }

  private async finish(
    tx: Tx,
    principal: Principal,
    before: Row,
    endDate: string,
  ): Promise<Row> {
    const row = await tx.position.update({
      where: { id: before.id },
      data: { endDate: fromDateText(endDate) },
      include: INCLUDE,
    });
    await this.record(tx, principal, before, row);
    return row;
  }

  /**
   * An open position is a current one (schema.md §9.4), so neither day may lie in the future: it
   * would be shown as held before it began, or as over while it still runs.
   */
  private assertDates(startDate: string, endDate: string | null): void {
    const today = toDateText(chapterToday(this.clock.now()))!;
    if (startDate > today) {
      throw invalidField('startDate', 'The first day cannot be in the future.');
    }
    if (endDate === null) return;
    if (endDate < startDate) {
      throw invalidField(
        'endDate',
        'The last day cannot be before the first day.',
      );
    }
    if (endDate > today) {
      throw invalidField('endDate', 'The last day cannot be in the future.');
    }
  }

  /** A retired title or team stays possible on the position that already has it. */
  private async assertChoices(
    tx: Tx,
    dto: SavePositionDto,
    before: Row | null,
  ): Promise<void> {
    const [live, title, team, session] = await Promise.all([
      this.members.liveIds([dto.memberId]),
      tx.positionTitle.findUnique({ where: { id: dto.titleId } }),
      dto.teamId ? tx.team.findUnique({ where: { id: dto.teamId } }) : null,
      tx.session.findUnique({ where: { id: dto.sessionId } }),
    ]);
    if (!live.has(dto.memberId) && before?.memberId !== dto.memberId) {
      throw invalidField('memberId', 'Choose a member.');
    }
    if (!title || (!title.isActive && title.id !== before?.positionTitleId)) {
      throw invalidField('titleId', 'Choose a position.');
    }
    if (
      dto.teamId &&
      (!team || (!team.isActive && team.id !== before?.teamId))
    ) {
      throw invalidField('teamId', 'Choose a team, or none.');
    }
    if (!session) throw invalidField('sessionId', 'Choose a session.');
  }

  private record(
    tx: Tx,
    principal: Principal,
    before: Row | null,
    after: Row,
  ): Promise<void> {
    return this.changes.record(
      tx,
      principal,
      AuditEntityType.POSITION,
      {
        id: after.id,
        subject: `${after.member.fullName}, ${after.title.name}`,
      },
      before && snapshot(before),
      snapshot(after),
    );
  }
}

async function find(tx: Tx, id: string): Promise<Row> {
  const row = await tx.position.findUnique({ where: { id }, include: INCLUDE });
  if (!row) throw organizationNotFound('position');
  return row;
}

const toDto = (row: Row): AdminPositionDto => ({
  id: row.id,
  member: { id: row.member.id, name: row.member.fullName },
  title: row.title,
  team: row.team,
  session: row.session,
  startDate: toDateText(row.startDate)!,
  endDate: toDateText(row.endDate),
  description: row.description,
  responsibilities: row.responsibilities,
});

const snapshot = (row: Row) => ({
  member: row.member.fullName,
  title: row.title.name,
  team: row.team?.name ?? null,
  session: row.session.name,
  startDate: toDateText(row.startDate),
  endDate: toDateText(row.endDate),
  description: row.description,
  responsibilities: row.responsibilities,
});
