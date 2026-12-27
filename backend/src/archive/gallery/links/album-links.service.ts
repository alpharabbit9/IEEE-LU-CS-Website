import { Injectable, Module } from '@nestjs/common';
import { PrismaService } from '../../../common/database/prisma.service.js';
import { VISIBLE_ALBUM } from '../album-record.js';

/**
 * What the events module needs to know about albums (GAL-06). It stands apart from the gallery
 * module, which itself asks about events: together they would be a cycle.
 */
@Injectable()
export class AlbumLinksService {
  constructor(private readonly prisma: PrismaService) {}

  /** The public album of an event. Null while it has none, or nothing is in it. */
  async slugOfEvent(eventId: string): Promise<string | null> {
    const album = await this.prisma.galleryAlbum.findFirst({
      where: { eventId, ...VISIBLE_ALBUM },
      select: { slug: true },
    });
    return album?.slug ?? null;
  }
}

@Module({
  providers: [AlbumLinksService],
  exports: [AlbumLinksService],
})
export class AlbumLinksModule {}
