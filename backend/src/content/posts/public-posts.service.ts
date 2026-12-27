import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../common/database/prisma.service.js';
import { decodeCursor, encodeCursor } from '../../common/http/cursor.js';
import type { Prisma } from '../../generated/prisma/client.js';
import {
  type Byline,
  MemberCardsService,
} from '../../members/member-cards.service.js';
import type { PostsQueryDto } from './dto/post-input.dto.js';
import type {
  PostFiltersDto,
  PostTypeDto,
  PublicPostCardDto,
  PublicPostDto,
  PublicPostListDto,
} from './dto/post.dto.js';
import { postNotFound, PostWriter } from './post-writer.service.js';

const PUBLISHED = { status: 'APPROVED', deletedAt: null } as const;

/** Everything a card shows. The body is left out: a list must not read whole articles. */
const CARD = {
  id: true,
  slug: true,
  title: true,
  excerpt: true,
  coverUrl: true,
  readingTimeMinutes: true,
  publishedAt: true,
  authorMemberId: true,
  type: { select: { code: true, name: true } },
  tags: {
    select: { tag: { select: { slug: true, name: true } } },
    orderBy: { tag: { slug: 'asc' } },
  },
} satisfies Prisma.PostSelect;

type CardRow = Prisma.PostGetPayload<{ select: typeof CARD }>;

const LATEST_FIRST = [
  { publishedAt: 'desc' },
  { id: 'desc' },
] satisfies Prisma.PostOrderByWithRelationInput[];

const RELATED = 3;
const RELATED_CANDIDATES = 30;
const FILTER_TAGS = 20;

/** Approved posts (POST-01, POST-04, MEM-13). Nothing else ever leaves here. */
@Injectable()
export class PublicPostsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly cards: MemberCardsService,
    private readonly writer: PostWriter,
  ) {}

  async list(query: PostsQueryDto): Promise<PublicPostListDto> {
    const authorId = query.author && (await this.cards.idBySlug(query.author));
    if (query.author && !authorId) {
      return { items: [], nextCursor: null, total: 0 };
    }
    const where: Prisma.PostWhereInput = {
      ...PUBLISHED,
      ...(authorId && { authorMemberId: authorId }),
      ...(query.type && { type: { code: query.type } }),
      ...(query.tag && { tags: { some: { tag: { slug: query.tag } } } }),
    };
    const cursor = query.cursor ? decodeCursor(query.cursor) : null;
    const [found, total] = await Promise.all([
      this.prisma.post.findMany({
        where: cursor
          ? { AND: [where, before(new Date(cursor.value), cursor.id)] }
          : where,
        select: CARD,
        orderBy: LATEST_FIRST,
        take: query.limit + 1,
      }),
      this.prisma.post.count({ where }),
    ]);
    const rows = found.slice(0, query.limit);
    const last = rows.at(-1);
    return {
      items: await this.toCards(rows),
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
  async filters(): Promise<PostFiltersDto> {
    const [types, tags] = await Promise.all([
      this.prisma.postType.findMany({
        where: { posts: { some: PUBLISHED } },
        select: { code: true, name: true },
        orderBy: { name: 'asc' },
      }),
      this.prisma.tag.findMany({
        where: { posts: { some: { post: PUBLISHED } } },
        select: {
          slug: true,
          name: true,
          _count: { select: { posts: { where: { post: PUBLISHED } } } },
        },
      }),
    ]);
    return {
      types,
      tags: tags
        .sort(
          (a, b) =>
            b._count.posts - a._count.posts || a.name.localeCompare(b.name),
        )
        .slice(0, FILTER_TAGS)
        .map(({ slug, name }) => ({ slug, name })),
    };
  }

  async detail(slug: string): Promise<PublicPostDto> {
    const row = await this.prisma.post.findFirst({
      where: { slug, ...PUBLISHED },
      select: { ...CARD, body: true },
    });
    if (!row) throw postNotFound();
    const [[card], related] = await Promise.all([
      this.toCards([row]),
      this.related(row),
    ]);
    return { ...card, body: this.writer.clean(row.body), related };
  }

  /** For the form. */
  types(): Promise<PostTypeDto[]> {
    return this.prisma.postType.findMany({
      select: { id: true, code: true, name: true },
      orderBy: { name: 'asc' },
    });
  }

  /** POST-04: the more tags in common the closer, then the same type, then the latest. */
  private async related(post: CardRow): Promise<PublicPostCardDto[]> {
    const tags = new Set(post.tags.map(({ tag }) => tag.slug));
    const candidates = await this.prisma.post.findMany({
      where: {
        ...PUBLISHED,
        id: { not: post.id },
        OR: [
          { type: { code: post.type.code } },
          { tags: { some: { tag: { slug: { in: [...tags] } } } } },
        ],
      },
      select: CARD,
      orderBy: LATEST_FIRST,
      take: RELATED_CANDIDATES,
    });
    const closeness = (row: CardRow) =>
      2 * row.tags.filter(({ tag }) => tags.has(tag.slug)).length +
      (row.type.code === post.type.code ? 1 : 0);
    // The sort is stable, so equally close ones stay latest first.
    return this.toCards(
      candidates.sort((a, b) => closeness(b) - closeness(a)).slice(0, RELATED),
    );
  }

  private async toCards(
    rows: readonly CardRow[],
  ): Promise<PublicPostCardDto[]> {
    const authors = await this.cards.bylines(
      rows.map(({ authorMemberId }) => authorMemberId),
    );
    return rows.map((row) => toCard(row, authors.get(row.authorMemberId)!));
  }
}

const before = (date: Date, id: string): Prisma.PostWhereInput => ({
  OR: [{ publishedAt: { lt: date } }, { publishedAt: date, id: { lt: id } }],
});

const toCard = (row: CardRow, author: Byline): PublicPostCardDto => ({
  slug: row.slug,
  title: row.title,
  excerpt: row.excerpt,
  coverUrl: row.coverUrl,
  readingTimeMinutes: row.readingTimeMinutes,
  publishedAt: row.publishedAt!.toISOString(),
  type: row.type,
  tags: row.tags.map(({ tag }) => tag),
  author,
});
