import { isDeepStrictEqual } from 'node:util';
import { Injectable } from '@nestjs/common';
import { AuditAction, AuditEntityType } from '../../audit/audit-actions.js';
import { AuditService } from '../../audit/audit.service.js';
import type { Principal } from '../../auth/principal.js';
import {
  MULTI_STEP_TRANSACTION_TIMEOUT_MS,
  PrismaService,
} from '../../common/database/prisma.service.js';
import { Prisma } from '../../generated/prisma/client.js';
import { type AlbumRecord, albumSnapshot, RECORD } from './album-record.js';
import { albumNotFound, EventAlbumExistsException } from './gallery.errors.js';

export type Tx = Prisma.TransactionClient;

/** The one way an album changes: lock it, work, record what differs. */
@Injectable()
export class AlbumChangesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  /** @param work gets the live, locked album. */
  change(
    principal: Principal,
    id: string,
    work: (tx: Tx, before: AlbumRecord) => Promise<unknown>,
    action: AuditAction = AuditAction.UPDATE,
  ): Promise<AlbumRecord> {
    return this.transaction(async (tx) => {
      const before = await this.lock(tx, id);
      if (before.deletedAt) throw albumNotFound();
      await work(tx, before);
      const after = await read(tx, id);
      const [old, now] = [albumSnapshot(before), albumSnapshot(after)];
      if (action !== AuditAction.UPDATE || !isDeepStrictEqual(old, now)) {
        await this.record(
          tx,
          principal,
          action,
          after,
          action === AuditAction.UPDATE ? { before: old, after: now } : {},
        );
      }
      return after;
    });
  }

  async transaction<T>(work: (tx: Tx) => Promise<T>): Promise<T> {
    try {
      return await this.prisma.$transaction(work, {
        timeout: MULTI_STEP_TRANSACTION_TIMEOUT_MS,
      });
    } catch (error) {
      // The only unique value a caller chooses: two live albums for one event.
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002' &&
        error.meta?.modelName === 'GalleryAlbum'
      ) {
        throw new EventAlbumExistsException();
      }
      throw error;
    }
  }

  /** The album, removed or not, held until the transaction ends. */
  async lock(tx: Tx, id: string): Promise<AlbumRecord> {
    const rows = await tx.$queryRaw<
      unknown[]
    >`SELECT id FROM gallery_albums WHERE id = ${id}::uuid FOR UPDATE`;
    if (rows.length === 0) throw albumNotFound();
    return read(tx, id);
  }

  record(
    tx: Tx,
    principal: Principal,
    action: AuditAction,
    album: { id: string; title: string },
    data: { before?: object; after?: object } = {},
  ): Promise<void> {
    return this.write(
      tx,
      principal,
      action,
      AuditEntityType.GALLERY_ALBUM,
      album.id,
      album.title,
      data,
    );
  }

  /** A photo or video, named by its caption or else by its album. */
  recordItem(
    tx: Tx,
    principal: Principal,
    action: AuditAction,
    item: { id: string; caption: string | null },
    album: { title: string },
    data: { before?: object; after?: object } = {},
  ): Promise<void> {
    return this.write(
      tx,
      principal,
      action,
      AuditEntityType.GALLERY_ITEM,
      item.id,
      item.caption ?? album.title,
      data,
    );
  }

  private write(
    tx: Tx,
    principal: Principal,
    action: AuditAction,
    entityType: AuditEntityType,
    entityId: string,
    subject: string,
    { before, after }: { before?: object; after?: object },
  ): Promise<void> {
    return this.audit.record(
      {
        actor: { userId: principal.userId },
        action,
        entityType,
        entityId,
        ...(before && { before: before as Prisma.InputJsonObject }),
        after: { ...after, subject },
      },
      tx,
    );
  }
}

const read = (tx: Tx, id: string): Promise<AlbumRecord> =>
  tx.galleryAlbum.findUniqueOrThrow({ where: { id }, include: RECORD });
