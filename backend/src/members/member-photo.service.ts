import { Injectable } from '@nestjs/common';
import { PrismaService } from '../common/database/prisma.service.js';
import type { Prisma } from '../generated/prisma/client.js';
import { StorageService } from '../storage/storage.service.js';
import { memberNotFound } from './members.errors.js';

export const MAX_PHOTO_BYTES = 4 * 1024 * 1024;

type AlongWithPhoto = (
  tx: Prisma.TransactionClient,
  change: { fullName: string; before: string | null; after: string | null },
) => Promise<void>;

/** One picture per member. New file, then the row, then the old file: the row never names a gap. */
@Injectable()
export class MemberPhotoService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
  ) {}

  async set(
    memberId: string,
    file: Buffer,
    alongWithPhoto?: AlongWithPhoto,
  ): Promise<void> {
    const member = await this.prisma.member.findFirst({
      where: { id: memberId, deletedAt: null },
      select: { id: true },
    });
    if (!member) throw memberNotFound();
    const { url } = await this.storage.uploadImage(
      'members',
      file,
      MAX_PHOTO_BYTES,
    );
    try {
      await this.replace(memberId, url, alongWithPhoto);
    } catch (error) {
      await this.storage.deleteByUrl(url);
      throw error;
    }
  }

  remove(memberId: string, alongWithPhoto?: AlongWithPhoto): Promise<void> {
    return this.replace(memberId, null, alongWithPhoto);
  }

  private async replace(
    memberId: string,
    photoUrl: string | null,
    alongWithPhoto?: AlongWithPhoto,
  ): Promise<void> {
    const previous = await this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM members WHERE id = ${memberId}::uuid FOR UPDATE`;
      const row = await tx.member.findFirst({
        where: { id: memberId, deletedAt: null },
        select: { photoUrl: true, fullName: true },
      });
      if (!row) throw memberNotFound();
      if (row.photoUrl === photoUrl) return null;
      await tx.member.update({ where: { id: memberId }, data: { photoUrl } });
      await alongWithPhoto?.(tx, {
        fullName: row.fullName,
        before: row.photoUrl,
        after: photoUrl,
      });
      return row.photoUrl;
    });
    if (previous) await this.storage.deleteByUrl(previous);
  }
}
