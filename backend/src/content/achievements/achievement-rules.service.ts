import { Injectable } from '@nestjs/common';
import { Clock } from '../../common/clock.js';
import { chapterToday, toDateText } from '../../common/dates.js';
import { invalidField } from '../../common/errors/app-exceptions.js';
import type { Tx } from '../../submissions/content-adapter.js';
import { ProjectLinksService } from '../projects/project-links.service.js';

/** What holds for an achievement whoever writes it down. */
@Injectable()
export class AchievementRules {
  constructor(
    private readonly clock: Clock,
    private readonly projects: ProjectLinksService,
  ) {}

  assertDate(date: string): void {
    if (date > toDateText(chapterToday(this.clock.now()))!) {
      throw invalidField('achievementDate', 'This date is in the future.');
    }
  }

  /** A retired category stays valid on the achievement that already has it. */
  async assertCategory(tx: Tx, id: string, keptId?: string): Promise<void> {
    if (id === keptId) return;
    const found = await tx.achievementCategory.count({
      where: { id, isActive: true },
    });
    if (found === 0) throw invalidField('categoryId', 'Choose a category.');
  }

  /** A published project the member worked on. What is linked already may stay (ACH-02). */
  async assertProject(
    tx: Tx,
    memberId: string,
    id: string | null | undefined,
    keptId?: string | null,
  ): Promise<void> {
    if (!id || id === keptId) return;
    if (!(await this.projects.isLinkable(tx, memberId, id))) {
      throw invalidField('projectId', 'Choose one of the published projects.');
    }
  }
}
