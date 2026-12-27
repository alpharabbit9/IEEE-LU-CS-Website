import { Injectable } from '@nestjs/common';
import { AuditAction } from '../../audit/audit-actions.js';
import type { Principal } from '../../auth/principal.js';
import { Clock } from '../../common/clock.js';
import { PrismaService } from '../../common/database/prisma.service.js';
import { invalidField } from '../../common/errors/app-exceptions.js';
import { freeSlug } from '../../common/text/slug.js';
import { EventRefsService } from '../../events/event-refs.service.js';
import type { Prisma } from '../../generated/prisma/client.js';
import { AlbumChangesService } from './album-changes.service.js';
import { albumSnapshot, CARD, RECORD, toAdminAlbum } from './album-record.js';
import type {
  AdminAlbumsQueryDto,
  CreateAlbumDto,
  UpdateAlbumDto,
} from './dto/gallery-input.dto.js';
import type { AdminAlbumDto, AdminAlbumListDto } from './dto/gallery.dto.js';
import { albumNotFound, itemNotFound } from './gallery.errors.js';

/** Albums in the dashboard (GAL-01, GAL-06). Access is checked by the controller's guards. */
@Injectable()
export class AlbumsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly changes: AlbumChangesService,
    private readonly events: EventRefsService,
    private readonly clock: Clock,
  ) {}

  async list(query: AdminAlbumsQueryDto): Promise<AdminAlbumListDto> {
    const { page, pageSize, search, year } = query;
    const contains = { contains: search, mode: 'insensitive' } as const;
    const where: Prisma.GalleryAlbumWhereInput = {
      deletedAt: query.removed ? { not: null } : null,
      ...(year && { year }),
      ...(search && {
        OR: [{ title: contains }, { event: { title: contains } }],
      }),
    };
    const [rows, total] = await Promise.all([
      this.prisma.galleryAlbum.findMany({
        where,
        include: { ...CARD, event: { select: { title: true } } },
        orderBy: [{ year: 'desc' }, { createdAt: 'desc' }, { id: 'desc' }],
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.galleryAlbum.count({ where }),
    ]);
    return {
      items: rows.map((row) => ({
        id: row.id,
        slug: row.slug,
        title: row.title,
        year: row.year,
        coverUrl: row.coverUrl ?? row.items.at(0)?.url ?? null,
        itemCount: row._count.items,
        eventTitle: row.event?.title ?? null,
        deletedAt: row.deletedAt?.toISOString() ?? null,
      })),
      total,
      page,
      pageSize,
    };
  }

  async get(id: string): Promise<AdminAlbumDto> {
    const album = await this.prisma.galleryAlbum.findUnique({
      where: { id },
      include: RECORD,
    });
    if (!album) throw albumNotFound();
    return toAdminAlbum(album);
  }

  async create(
    principal: Principal,
    dto: CreateAlbumDto,
  ): Promise<AdminAlbumDto> {
    await this.assertEvent(dto.eventId);
    const album = await this.changes.transaction(async (tx) => {
      // One at a time, so two albums with one title cannot race for one address.
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('gallery_albums.create'))`;
      const row = await tx.galleryAlbum.create({
        data: {
          ...dto,
          slug: await freeSlug(
            dto.title.endsWith(String(dto.year))
              ? dto.title
              : `${dto.title} ${dto.year}`,
            'album',
            async (slug) =>
              (await tx.galleryAlbum.count({ where: { slug } })) > 0,
          ),
          createdBy: principal.userId,
        },
        include: RECORD,
      });
      await this.changes.record(tx, principal, AuditAction.CREATE, row, {
        after: albumSnapshot(row),
      });
      return row;
    });
    return toAdminAlbum(album);
  }

  /** The address stays, whatever happens to the title. */
  async update(
    principal: Principal,
    id: string,
    dto: UpdateAlbumDto,
  ): Promise<AdminAlbumDto> {
    const album = await this.changes.change(
      principal,
      id,
      async (tx, before) => {
        if (dto.eventId !== before.eventId) await this.assertEvent(dto.eventId);
        await tx.galleryAlbum.update({ where: { id }, data: dto });
      },
    );
    return toAdminAlbum(album);
  }

  async setCover(
    principal: Principal,
    id: string,
    itemId: string | null,
  ): Promise<AdminAlbumDto> {
    const album = await this.changes.change(
      principal,
      id,
      async (tx, before) => {
        const item = before.items.find((one) => one.id === itemId);
        if (itemId && item?.type !== 'IMAGE') throw itemNotFound();
        await tx.galleryAlbum.update({
          where: { id },
          data: { coverUrl: item?.url ?? null },
        });
      },
    );
    return toAdminAlbum(album);
  }

  /** Takes it off the website with everything in it; nothing is destroyed (ADM-05). */
  async remove(principal: Principal, id: string): Promise<void> {
    await this.changes.change(
      principal,
      id,
      (tx) =>
        tx.galleryAlbum.update({
          where: { id },
          data: { deletedAt: this.clock.now() },
        }),
      AuditAction.DELETE,
    );
  }

  async restore(principal: Principal, id: string): Promise<AdminAlbumDto> {
    const album = await this.changes.transaction(async (tx) => {
      const before = await this.changes.lock(tx, id);
      if (!before.deletedAt) return before;
      const row = await tx.galleryAlbum.update({
        where: { id },
        data: { deletedAt: null },
        include: RECORD,
      });
      await this.changes.record(tx, principal, AuditAction.RESTORE, row);
      return row;
    });
    return toAdminAlbum(album);
  }

  private async assertEvent(id: string | null | undefined): Promise<void> {
    if (id && !(await this.events.option(id))) {
      throw invalidField('eventId', 'Choose an event that still exists.');
    }
  }
}
