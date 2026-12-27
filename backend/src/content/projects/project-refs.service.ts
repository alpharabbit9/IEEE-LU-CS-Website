import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../common/database/prisma.service.js';
import {
  distinctIds,
  MAX_OPTIONS,
  type RecordOption,
  type RecordRef,
} from '../../common/record-ref.js';
import { MemberCardsService } from '../../members/member-cards.service.js';

const PUBLISHED = { status: 'APPROVED', deletedAt: null } as const;

/** Published projects as the history timeline links to them. */
@Injectable()
export class ProjectRefsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly cards: MemberCardsService,
  ) {}

  async published(
    ids: readonly (string | null)[],
  ): Promise<Map<string, RecordRef>> {
    const rows = await this.prisma.project.findMany({
      where: { id: { in: distinctIds(ids) }, ...PUBLISHED },
      select: {
        id: true,
        slug: true,
        title: true,
        team: {
          select: { memberId: true },
          orderBy: { displayOrder: 'asc' },
        },
      },
    });
    const people = await this.cards.publicRefs(
      rows.flatMap(({ team }) => team.map(({ memberId }) => memberId)),
    );
    return new Map(
      rows.map(({ id, slug, title, team }) => {
        const first = team.find(({ memberId }) => people.has(memberId ?? ''));
        const member = people.get(first?.memberId ?? '')?.slug ?? null;
        return [id, { title, key: slug, member }];
      }),
    );
  }

  /** @param id only this one, when given. */
  async options(search?: string, id?: string): Promise<RecordOption[]> {
    const rows = await this.prisma.project.findMany({
      where: {
        ...PUBLISHED,
        id,
        ...(search && { title: { contains: search, mode: 'insensitive' } }),
      },
      select: { id: true, title: true, publishedAt: true, createdAt: true },
      orderBy: [{ publishedAt: 'desc' }, { id: 'desc' }],
      take: MAX_OPTIONS,
    });
    return rows.map((row) => ({
      id: row.id,
      title: row.title,
      year: (row.publishedAt ?? row.createdAt).getUTCFullYear(),
    }));
  }

  countPublished(): Promise<number> {
    return this.prisma.project.count({ where: PUBLISHED });
  }
}
