import { randomUUID } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { AuditAction } from '../../audit/audit-actions.js';
import type { Principal } from '../../auth/principal.js';
import { Clock } from '../../common/clock.js';
import { PrismaService } from '../../common/database/prisma.service.js';
import { fromDateText } from '../../common/dates.js';
import { invalidField } from '../../common/errors/app-exceptions.js';
import { StorageService } from '../../storage/storage.service.js';
import { AlbumChangesService, type Tx } from './album-changes.service.js';
import {
  type AlbumRecord,
  type ItemRow,
  toAdminAlbum,
  toAdminItem,
} from './album-record.js';
import type {
  AddPhotoDto,
  AddVideoDto,
  UpdateItemDto,
} from './dto/gallery-input.dto.js';
import type {
  AdminAlbumDto,
  AdminItemDto,
  UploadTicketsDto,
} from './dto/gallery.dto.js';
import {
  AlbumFullException,
  albumNotFound,
  itemNotFound,
  MAX_ALBUM_ITEMS,
  UploadNotFoundException,
} from './gallery.errors.js';
import { videoEmbedUrl } from './video-embed.js';

export const MAX_PHOTO_BYTES = 15 * 1024 * 1024;
/** Enough for a large screen in the viewer; the page itself asks for smaller sizes (GAL-04). */
const MAX_PHOTO_SIDE = 2560;

/**
 * Photos and videos of an album. A photo takes three steps, so that its bytes never pass through
 * the website's own server (ADR 0035 §2): `requestUploads` gives addresses, the browser sends the
 * files there, `addPhoto` checks what arrived and puts it into the album.
 */
@Injectable()
export class ItemsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly changes: AlbumChangesService,
    private readonly storage: StorageService,
    private readonly clock: Clock,
  ) {}

  async requestUploads(
    albumId: string,
    count: number,
  ): Promise<UploadTicketsDto> {
    await this.assertLive(albumId);
    const live = await this.prisma.galleryItem.aggregate({
      where: { albumId, deletedAt: null },
      _count: true,
      _max: { displayOrder: true },
    });
    if (live._count + count > MAX_ALBUM_ITEMS) throw new AlbumFullException();
    const uploads = await Promise.all(
      Array.from({ length: count }, async () => {
        const uploadId = randomUUID();
        const url = await this.storage.createUploadUrl(
          uploadName(albumId, uploadId),
        );
        return { uploadId, url };
      }),
    );
    return { uploads, firstOrder: (live._max.displayOrder ?? -1) + 1 };
  }

  /** Repeating it, for example after a lost answer, gives the same photo again. */
  async addPhoto(
    principal: Principal,
    albumId: string,
    { uploadId, displayOrder, ...texts }: AddPhotoDto,
  ): Promise<AdminItemDto> {
    await this.assertLive(albumId);
    const known = await this.prisma.galleryItem.findFirst({
      where: { id: uploadId, albumId },
    });
    if (known) return toAdminItem(known);

    const name = uploadName(albumId, uploadId);
    const file = await this.storage.readUpload(name, MAX_PHOTO_BYTES);
    if (!file) throw new UploadNotFoundException();
    const picture = await this.storage
      .uploadImage('gallery', file, MAX_PHOTO_BYTES, MAX_PHOTO_SIDE)
      .catch(async (error: unknown) => {
        // A file that is no picture will not become one: do not keep it.
        await this.storage.deleteUpload(name);
        throw error;
      });
    try {
      const item = await this.add(principal, albumId, {
        id: uploadId,
        type: 'IMAGE',
        url: picture.url,
        storagePath: picture.path,
        width: picture.width,
        height: picture.height,
        displayOrder,
        ...toTexts(texts),
      });
      await this.storage.deleteUpload(name);
      return toAdminItem(item);
    } catch (error) {
      await this.storage.deleteByUrl(picture.url);
      throw error;
    }
  }

  /** For an upload somebody cancelled after its file had arrived. */
  async cancelUpload(albumId: string, uploadId: string): Promise<void> {
    await this.assertLive(albumId);
    await this.storage.deleteUpload(uploadName(albumId, uploadId));
  }

  async addVideo(
    principal: Principal,
    albumId: string,
    { url, ...texts }: AddVideoDto,
  ): Promise<AdminItemDto> {
    const embed = videoEmbedUrl(url);
    if (!embed) {
      throw invalidField(
        'url',
        'Paste the address of a video on YouTube or Vimeo.',
      );
    }
    const item = await this.add(principal, albumId, {
      type: 'VIDEO_EMBED',
      url: embed,
      ...toTexts(texts),
    });
    return toAdminItem(item);
  }

  async update(
    principal: Principal,
    id: string,
    dto: UpdateItemDto,
  ): Promise<AdminItemDto> {
    const item = await this.changeItem(id, async (tx, before, album) => {
      const after = await tx.galleryItem.update({
        where: { id },
        data: toTexts(dto),
      });
      await this.changes.recordItem(
        tx,
        principal,
        AuditAction.UPDATE,
        after,
        album,
        { before: textsOf(before), after: textsOf(after) },
      );
      return after;
    });
    return toAdminItem(item);
  }

  /** Off the website, not destroyed. A cover that is removed is no cover any more. */
  async remove(principal: Principal, id: string): Promise<void> {
    await this.changeItem(id, async (tx, before, album) => {
      const after = await tx.galleryItem.update({
        where: { id },
        data: { deletedAt: this.clock.now() },
      });
      if (album.coverUrl === before.url) {
        await tx.galleryAlbum.update({
          where: { id: album.id },
          data: { coverUrl: null },
        });
      }
      await this.changes.recordItem(
        tx,
        principal,
        AuditAction.DELETE,
        after,
        album,
      );
      return after;
    });
  }

  async restore(principal: Principal, id: string): Promise<AdminItemDto> {
    const item = await this.changeItem(
      id,
      async (tx, before, album) => {
        if (!before.deletedAt) return before;
        if (album.items.length >= MAX_ALBUM_ITEMS) {
          throw new AlbumFullException();
        }
        const after = await tx.galleryItem.update({
          where: { id },
          data: { deletedAt: null },
        });
        await this.changes.recordItem(
          tx,
          principal,
          AuditAction.RESTORE,
          after,
          album,
        );
        return after;
      },
      true,
    );
    return toAdminItem(item);
  }

  /** Needs the whole album, so an order made before somebody added a photo is refused. */
  async order(
    principal: Principal,
    albumId: string,
    itemIds: readonly string[],
  ): Promise<AdminAlbumDto> {
    const album = await this.changes.change(
      principal,
      albumId,
      async (tx, { items }) => {
        const present = new Set(items.map(({ id }) => id));
        if (
          itemIds.length !== present.size ||
          !itemIds.every((id) => present.has(id))
        ) {
          throw invalidField(
            'itemIds',
            'The album changed in the meantime. Reload it and try again.',
          );
        }
        await tx.$executeRaw`
          UPDATE gallery_items SET display_order = place.number - 1, updated_at = now()
          FROM unnest(${itemIds}::uuid[]) WITH ORDINALITY AS place(id, number)
          WHERE gallery_items.id = place.id`;
      },
    );
    return toAdminAlbum(album);
  }

  private async add(
    principal: Principal,
    albumId: string,
    data: Omit<
      Parameters<Tx['galleryItem']['create']>[0]['data'],
      'albumId' | 'album' | 'displayOrder'
    > & { displayOrder?: number },
  ): Promise<ItemRow> {
    return this.changes.transaction(async (tx) => {
      const album = await this.changes.lock(tx, albumId);
      if (album.deletedAt) throw albumNotFound();
      if (album.items.length >= MAX_ALBUM_ITEMS) throw new AlbumFullException();
      const last = Math.max(-1, ...album.items.map((one) => one.displayOrder));
      const item = await tx.galleryItem.create({
        data: { displayOrder: last + 1, ...data, albumId } as Parameters<
          Tx['galleryItem']['create']
        >[0]['data'],
      });
      await this.changes.recordItem(
        tx,
        principal,
        AuditAction.CREATE,
        item,
        album,
        { after: { album: album.title, type: item.type } },
      );
      return item;
    });
  }

  private changeItem(
    id: string,
    work: (tx: Tx, item: ItemRow, album: AlbumRecord) => Promise<ItemRow>,
    includeRemoved = false,
  ): Promise<ItemRow> {
    return this.changes.transaction(async (tx) => {
      const found = await tx.galleryItem.findUnique({ where: { id } });
      if (!found) throw itemNotFound();
      const album = await this.changes.lock(tx, found.albumId);
      // Read again: it may have changed before the lock was ours.
      const item = await tx.galleryItem.findUniqueOrThrow({ where: { id } });
      if (album.deletedAt || (item.deletedAt && !includeRemoved)) {
        throw itemNotFound();
      }
      return work(tx, item, album);
    });
  }

  private async assertLive(albumId: string): Promise<void> {
    const album = await this.prisma.galleryAlbum.findFirst({
      where: { id: albumId, deletedAt: null },
      select: { id: true },
    });
    if (!album) throw albumNotFound();
  }
}

const uploadName = (albumId: string, uploadId: string) =>
  `gallery/${albumId}/${uploadId}`;

const toTexts = ({ takenAt, ...texts }: UpdateItemDto) => ({
  ...texts,
  ...(takenAt !== undefined && {
    takenAt: takenAt === null ? null : fromDateText(takenAt),
  }),
});

const textsOf = ({ caption, altText, takenAt }: ItemRow) => ({
  caption,
  altText,
  takenAt: takenAt?.toISOString().slice(0, 10) ?? null,
});
