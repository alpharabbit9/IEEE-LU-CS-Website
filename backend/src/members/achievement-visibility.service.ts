import { Injectable } from '@nestjs/common';
import { PrismaService } from '../common/database/prisma.service.js';
import { mergePrivacy, readHiddenAchievements } from './privacy.js';

/** Which achievements a member keeps off the site (PRIV-04). Kept with their other privacy choices. */
@Injectable()
export class AchievementVisibilityService {
  constructor(private readonly prisma: PrismaService) {}

  async hiddenIds(memberIds: readonly string[]): Promise<Set<string>> {
    if (memberIds.length === 0) return new Set();
    const rows = await this.prisma.member.findMany({
      where: { id: { in: [...new Set(memberIds)] } },
      select: { privacySettings: true },
    });
    return new Set(
      rows.flatMap((row) => readHiddenAchievements(row.privacySettings)),
    );
  }

  async set(
    memberId: string,
    achievementId: string,
    isPublic: boolean,
  ): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      // Shares its column with the profile switches, so saves take turns.
      await tx.$queryRaw`SELECT id FROM members WHERE id = ${memberId}::uuid FOR UPDATE`;
      const { privacySettings } = await tx.member.findUniqueOrThrow({
        where: { id: memberId },
        select: { privacySettings: true },
      });
      const others = readHiddenAchievements(privacySettings).filter(
        (id) => id !== achievementId,
      );
      await tx.member.update({
        where: { id: memberId },
        data: {
          privacySettings: mergePrivacy(privacySettings, {
            hiddenAchievements: isPublic ? others : [...others, achievementId],
          }),
        },
      });
    });
  }
}
