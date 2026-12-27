import { Injectable } from '@nestjs/common';
import { ApiProperty } from '@nestjs/swagger';
import { PrismaService } from '../../common/database/prisma.service.js';
import { toDateText } from '../../common/dates.js';
import type { Prisma } from '../../generated/prisma/client.js';

const nullable = { type: String, nullable: true } as const;

/** A position as everyone may see it (PRIV-01). */
export class PublicPositionDto {
  @ApiProperty({ example: 'Chairperson' }) title!: string;
  @ApiProperty(nullable) team!: string | null;
  @ApiProperty({ example: '2026-2027' }) session!: string;
  @ApiProperty({ format: 'date' }) startDate!: string;
  @ApiProperty({ ...nullable, format: 'date', description: 'Null while held.' })
  endDate!: string | null;
  @ApiProperty(nullable) description!: string | null;
  @ApiProperty(nullable) responsibilities!: string | null;
}

export class SlugNameDto {
  @ApiProperty() slug!: string;
  @ApiProperty() name!: string;
}

/** Slugs of a title or team, or the name of a session. */
export interface PositionFilter {
  position?: string;
  team?: string;
  session?: string;
}

const SELECT = {
  memberId: true,
  startDate: true,
  endDate: true,
  description: true,
  responsibilities: true,
  title: { select: { name: true, slug: true, displayOrder: true } },
  team: { select: { name: true, slug: true, displayOrder: true } },
  session: { select: { name: true, startDate: true } },
} satisfies Prisma.PositionSelect;

/** Positions for the public pages of members. Current means: not ended. */
@Injectable()
export class PositionHistoryService {
  constructor(private readonly prisma: PrismaService) {}

  /** Keyed by member id: latest session first, then by rank. Members without any are absent. */
  async ofMembers(
    memberIds: readonly string[],
    isCurrentOnly = false,
  ): Promise<Map<string, PublicPositionDto[]>> {
    if (memberIds.length === 0) return new Map();
    const rows = await this.prisma.position.findMany({
      where: {
        memberId: { in: [...memberIds] },
        ...(isCurrentOnly && { endDate: null }),
      },
      select: SELECT,
      orderBy: [
        { session: { startDate: 'desc' } },
        { title: { displayOrder: 'asc' } },
        { startDate: 'desc' },
        { id: 'asc' },
      ],
    });
    const byMember = new Map<string, PublicPositionDto[]>();
    for (const row of rows) {
      const positions = byMember.get(row.memberId) ?? [];
      positions.push({
        title: row.title.name,
        team: row.team?.name ?? null,
        session: row.session.name,
        startDate: toDateText(row.startDate)!,
        endDate: toDateText(row.endDate),
        description: row.description,
        responsibilities: row.responsibilities,
      });
      byMember.set(row.memberId, positions);
    }
    return byMember;
  }

  /** Who holds, or with `isCurrentOnly` false ever held, a position that matches all filters. */
  async memberIds(
    filter: PositionFilter,
    isCurrentOnly: boolean,
  ): Promise<string[]> {
    const rows = await this.prisma.position.findMany({
      where: {
        ...(isCurrentOnly && { endDate: null }),
        ...(filter.position && { title: { slug: filter.position } }),
        ...(filter.team && { team: { slug: filter.team } }),
        ...(filter.session && { session: { name: filter.session } }),
      },
      select: { memberId: true },
      distinct: ['memberId'],
    });
    return rows.map(({ memberId }) => memberId);
  }

  /** What these members can be filtered by, each list in its own order. */
  async filters(
    memberIds: readonly string[],
    isCurrentOnly: boolean,
  ): Promise<{
    positions: SlugNameDto[];
    teams: SlugNameDto[];
    sessions: string[];
  }> {
    const held = {
      positions: {
        some: {
          memberId: { in: [...memberIds] },
          ...(isCurrentOnly && { endDate: null }),
        },
      },
    };
    const [positions, teams, sessions] = await Promise.all([
      this.prisma.positionTitle.findMany({
        where: held,
        select: { slug: true, name: true },
        orderBy: { displayOrder: 'asc' },
      }),
      this.prisma.team.findMany({
        where: held,
        select: { slug: true, name: true },
        orderBy: { displayOrder: 'asc' },
      }),
      this.prisma.session.findMany({
        where: held,
        select: { name: true },
        orderBy: { startDate: 'desc' },
      }),
    ]);
    return { positions, teams, sessions: sessions.map(({ name }) => name) };
  }
}
