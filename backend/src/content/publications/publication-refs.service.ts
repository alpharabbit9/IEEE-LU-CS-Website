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

/** Published papers as the history timeline links to them. */
@Injectable()
export class PublicationRefsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly cards: MemberCardsService,
  ) {}

  async published(
    ids: readonly (string | null)[],
  ): Promise<Map<string, RecordRef>> {
    const rows = await this.prisma.publication.findMany({
      where: { id: { in: distinctIds(ids) }, ...PUBLISHED },
      select: {
        id: true,
        slug: true,
        title: true,
        authors: {
          select: { memberId: true },
          orderBy: { authorOrder: 'asc' },
        },
      },
    });
    const people = await this.cards.publicRefs(
      rows.flatMap(({ authors }) => authors.map(({ memberId }) => memberId)),
    );
    return new Map(
      rows.map(({ id, slug, title, authors }) => {
        const first = authors.find(({ memberId }) =>
          people.has(memberId ?? ''),
        );
        const member = people.get(first?.memberId ?? '')?.slug ?? null;
        return [id, { title, key: slug, member }];
      }),
    );
  }

  /** @param id only this one, when given. */
  async options(search?: string, id?: string): Promise<RecordOption[]> {
    const rows = await this.prisma.publication.findMany({
      where: {
        ...PUBLISHED,
        id,
        ...(search && { title: { contains: search, mode: 'insensitive' } }),
      },
      select: { id: true, title: true, publicationDate: true },
      orderBy: [{ publicationDate: 'desc' }, { id: 'desc' }],
      take: MAX_OPTIONS,
    });
    return rows.map(({ id: found, title, publicationDate }) => ({
      id: found,
      title,
      year: publicationDate.getUTCFullYear(),
    }));
  }

  countPublished(): Promise<number> {
    return this.prisma.publication.count({ where: PUBLISHED });
  }
}
