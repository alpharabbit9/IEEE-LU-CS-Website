import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../common/database/prisma.service.js';
import { invalidField } from '../../common/errors/app-exceptions.js';
import { decodeCursor, encodeCursor } from '../../common/http/cursor.js';
import { EventRefsService } from '../../events/event-refs.service.js';
import type { Prisma } from '../../generated/prisma/client.js';
import { CARD, LIVE_ITEMS, VISIBLE_ALBUM } from './album-record.js';
import type {
  AlbumPageQueryDto,
  AlbumsQueryDto,
} from './dto/gallery-input.dto.js';
import type { AlbumDto, AlbumListDto } from './dto/gallery.dto.js';
import { albumNotFound } from './gallery.errors.js';

/** Albums as visitors see them (GAL-01, GAL-02, GAL-06). */
@Injectable()
export class PublicGalleryService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly events: EventRefsService,
  ) {}

  /** The latest year first, and in it the latest album. */
  async list(query: AlbumsQueryDto): Promise<AlbumListDto> {
    const where: Prisma.GalleryAlbumWhereInput = {
      ...VISIBLE_ALBUM,
      ...(query.year && { year: query.year }),
    };
    const [found, total] = await Promise.all([
      this.prisma.galleryAlbum.findMany({
        where: query.cursor
          ? { AND: [where, afterAlbum(query.cursor)] }
          : where,
        include: CARD,
        orderBy: [{ year: 'desc' }, { createdAt: 'desc' }, { id: 'desc' }],
        take: query.limit + 1,
      }),
      this.prisma.galleryAlbum.count({ where }),
    ]);
    const rows = found.slice(0, query.limit);
    const last = rows.at(-1);
    return {
      items: rows.map((row) => ({
        slug: row.slug,
        title: row.title,
        year: row.year,
        coverUrl: row.coverUrl ?? row.items.at(0)?.url ?? null,
        itemCount: row._count.items,
      })),
      nextCursor:
        last && found.length > rows.length
          ? encodeCursor({
              value: `${last.year} ${last.createdAt.toISOString()}`,
              id: last.id,
            })
          : null,
      total,
    };
  }

  async years(): Promise<number[]> {
    const rows = await this.prisma.galleryAlbum.findMany({
      where: VISIBLE_ALBUM,
      select: { year: true },
      distinct: ['year'],
      orderBy: { year: 'desc' },
    });
    return rows.map(({ year }) => year);
  }

  album(slug: string, query: AlbumPageQueryDto): Promise<AlbumDto> {
    return this.read({ slug }, query);
  }

  /** The album of an event, found by the event's address. */
  ofEvent(eventSlug: string, query: AlbumPageQueryDto): Promise<AlbumDto> {
    return this.read(
      {
        event: {
          slug: eventSlug,
          publishedAt: { not: null },
          deletedAt: null,
        },
      },
      query,
    );
  }

  private async read(
    which: Prisma.GalleryAlbumWhereInput,
    query: AlbumPageQueryDto,
  ): Promise<AlbumDto> {
    const album = await this.prisma.galleryAlbum.findFirst({
      where: { AND: [VISIBLE_ALBUM, which] },
      include: CARD,
    });
    if (!album) throw albumNotFound();
    const [found, events] = await Promise.all([
      this.prisma.galleryItem.findMany({
        where: {
          albumId: album.id,
          deletedAt: null,
          ...(query.cursor && afterItem(query.cursor)),
        },
        orderBy: LIVE_ITEMS.orderBy,
        take: query.limit + 1,
      }),
      this.events.published([album.eventId]),
    ]);
    const items = found.slice(0, query.limit);
    const last = items.at(-1);
    const event = album.eventId ? events.get(album.eventId) : undefined;
    return {
      slug: album.slug,
      title: album.title,
      year: album.year,
      description: album.description,
      coverUrl: album.coverUrl ?? album.items.at(0)?.url ?? null,
      itemCount: album._count.items,
      event: event ? { slug: event.slug, title: event.title } : null,
      items: items.map((item) => ({
        id: item.id,
        type: item.type,
        url: item.url,
        width: item.width,
        height: item.height,
        caption: item.caption,
        altText: item.altText,
      })),
      nextCursor:
        last && found.length > items.length
          ? encodeCursor({ value: String(last.displayOrder), id: last.id })
          : null,
    };
  }
}

const badCursor = () => invalidField('cursor', 'This page link is not valid.');

function afterAlbum(cursor: string): Prisma.GalleryAlbumWhereInput {
  const { value, id } = decodeCursor(cursor);
  const [year, created] = [Number(value.slice(0, 4)), new Date(value.slice(5))];
  if (!Number.isInteger(year) || Number.isNaN(created.getTime())) {
    throw badCursor();
  }
  return {
    OR: [
      { year: { lt: year } },
      { year, createdAt: { lt: created } },
      { year, createdAt: created, id: { lt: id } },
    ],
  };
}

function afterItem(cursor: string): Prisma.GalleryItemWhereInput {
  const { value, id } = decodeCursor(cursor);
  const displayOrder = Number(value);
  if (!Number.isSafeInteger(displayOrder)) throw badCursor();
  return {
    OR: [
      { displayOrder: { gt: displayOrder } },
      { displayOrder, id: { gt: id } },
    ],
  };
}
