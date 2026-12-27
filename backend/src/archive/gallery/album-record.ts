import type { Prisma } from '../../generated/prisma/client.js';
import { toDateText } from '../../common/dates.js';
import type { AdminAlbumDto, AdminItemDto } from './dto/gallery.dto.js';

export const LIVE_ITEMS = {
  where: { deletedAt: null },
  orderBy: [{ displayOrder: 'asc' }, { id: 'asc' }],
} satisfies Prisma.GalleryAlbum$itemsArgs;

/** An empty album is still being prepared: visitors do not see it. */
export const VISIBLE_ALBUM = {
  deletedAt: null,
  items: { some: { deletedAt: null } },
} satisfies Prisma.GalleryAlbumWhereInput;

/** What a list needs: how many there are, and the picture that stands for the album. */
export const CARD = {
  _count: { select: { items: { where: { deletedAt: null } } } },
  items: {
    ...LIVE_ITEMS,
    where: { deletedAt: null, type: 'IMAGE' },
    take: 1,
    select: { url: true },
  },
} satisfies Prisma.GalleryAlbumInclude;

export const RECORD = {
  event: { select: { id: true, title: true } },
  items: LIVE_ITEMS,
} satisfies Prisma.GalleryAlbumInclude;

export type AlbumRecord = Prisma.GalleryAlbumGetPayload<{
  include: typeof RECORD;
}>;
export type ItemRow = AlbumRecord['items'][number];

export const toAdminItem = (item: ItemRow): AdminItemDto => ({
  id: item.id,
  type: item.type,
  url: item.url,
  width: item.width,
  height: item.height,
  caption: item.caption,
  altText: item.altText,
  takenAt: toDateText(item.takenAt),
});

export const toAdminAlbum = (album: AlbumRecord): AdminAlbumDto => ({
  id: album.id,
  slug: album.slug,
  title: album.title,
  description: album.description,
  year: album.year,
  event: album.event,
  coverUrl: album.coverUrl,
  deletedAt: album.deletedAt?.toISOString() ?? null,
  items: album.items.map(toAdminItem),
});

/** What the audit log compares. */
export const albumSnapshot = (album: AlbumRecord) => ({
  title: album.title,
  description: album.description,
  year: album.year,
  event: album.event?.title ?? null,
  cover: album.coverUrl,
});
