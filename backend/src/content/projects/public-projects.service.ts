import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../common/database/prisma.service.js';
import { fromDateText } from '../../common/dates.js';
import { decodeCursor, encodeCursor } from '../../common/http/cursor.js';
import type { Prisma } from '../../generated/prisma/client.js';
import { MemberCardsService } from '../../members/member-cards.service.js';
import {
  ContributorsService,
  toPublicPerson,
} from '../people/contributors.service.js';
import type { ProjectsQueryDto } from './dto/project-input.dto.js';
import type {
  ProjectCategoryDto,
  ProjectFiltersDto,
  PublicProjectDto,
  PublicProjectListDto,
} from './dto/project.dto.js';
import {
  describeProject,
  FULL_PROJECT,
  type ProjectRow,
} from './project-record.js';

const PUBLISHED = { status: 'APPROVED', deletedAt: null } as const;

/** Approved projects (INN-01..03, MEM-11). Nothing else ever leaves here. */
@Injectable()
export class PublicProjectsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly cards: MemberCardsService,
    private readonly people: ContributorsService,
  ) {}

  async list(query: ProjectsQueryDto): Promise<PublicProjectListDto> {
    const memberId = query.member && (await this.cards.idBySlug(query.member));
    if (query.member && !memberId) {
      return { items: [], nextCursor: null, total: 0 };
    }
    const where: Prisma.ProjectWhereInput = {
      ...PUBLISHED,
      ...(memberId && { team: { some: { memberId } } }),
      ...(query.category && { category: { slug: query.category } }),
      ...(query.year && inYear(query.year)),
    };
    const cursor = query.cursor ? decodeCursor(query.cursor) : null;
    const [found, total] = await Promise.all([
      this.prisma.project.findMany({
        where: cursor
          ? { AND: [where, before(new Date(cursor.value), cursor.id)] }
          : where,
        include: FULL_PROJECT,
        orderBy: [{ publishedAt: 'desc' }, { id: 'desc' }],
        take: query.limit + 1,
      }),
      this.prisma.project.count({ where }),
    ]);
    const rows = found.slice(0, query.limit);
    const last = rows.at(-1);
    return {
      items: await this.toPublic(rows),
      nextCursor:
        last && found.length > rows.length
          ? encodeCursor({
              value: last.publishedAt!.toISOString(),
              id: last.id,
            })
          : null,
      total,
    };
  }

  /** Only choices that lead to something. */
  async filters(): Promise<ProjectFiltersDto> {
    const [categories, dates, team] = await Promise.all([
      this.prisma.projectCategory.findMany({
        where: { projects: { some: PUBLISHED } },
        select: { slug: true, name: true },
        orderBy: { displayOrder: 'asc' },
      }),
      this.prisma.project.findMany({
        where: PUBLISHED,
        select: { startedAt: true, completedAt: true },
      }),
      this.prisma.projectMember.findMany({
        where: { memberId: { not: null }, project: PUBLISHED },
        select: { memberId: true },
        distinct: ['memberId'],
      }),
    ]);
    const members = await this.cards.publicRefs(
      team.map(({ memberId }) => memberId),
    );
    return {
      categories,
      years: [
        ...new Set(
          dates.flatMap(
            ({ startedAt, completedAt }) =>
              (completedAt ?? startedAt)?.getUTCFullYear() ?? [],
          ),
        ),
      ].sort((a, b) => b - a),
      members: [...members.values()]
        .map(({ slug, fullName }) => ({ slug, name: fullName }))
        .sort((a, b) => a.name.localeCompare(b.name)),
    };
  }

  /** For the form. */
  categories(): Promise<ProjectCategoryDto[]> {
    return this.prisma.projectCategory.findMany({
      where: { isActive: true },
      select: { id: true, slug: true, name: true },
      orderBy: { displayOrder: 'asc' },
    });
  }

  private async toPublic(
    rows: readonly ProjectRow[],
  ): Promise<PublicProjectDto[]> {
    const bylines = await this.people.bylines(rows.flatMap(({ team }) => team));
    return rows.map((row) => ({
      ...describeProject(row),
      category: { slug: row.category.slug, name: row.category.name },
      team: row.team.map((person) => ({
        ...toPublicPerson(person, bylines),
        role: person.role,
      })),
    }));
  }
}

/** The year of a project is the one it was finished in, or else begun. */
const inYear = (year: number): Prisma.ProjectWhereInput => {
  const range = {
    gte: fromDateText(`${year}-01-01`),
    lte: fromDateText(`${year}-12-31`),
  };
  return {
    OR: [{ completedAt: range }, { completedAt: null, startedAt: range }],
  };
};

const before = (date: Date, id: string): Prisma.ProjectWhereInput => ({
  OR: [{ publishedAt: { lt: date } }, { publishedAt: date, id: { lt: id } }],
});
