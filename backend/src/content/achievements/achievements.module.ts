import { StatisticsSignalModule } from '../../statistics/statistics-signal.js';
import { Module } from '@nestjs/common';
import { AccessControlModule } from '../../access-control/access-control.module.js';
import { AuditModule } from '../../audit/audit.module.js';
import { MembersModule } from '../../members/members.module.js';
import { StorageModule } from '../../storage/storage.module.js';
import { SubmissionsModule } from '../../submissions/submissions.module.js';
import { ProjectsModule } from '../projects/projects.module.js';
import { AchievementAdapter } from './achievement.adapter.js';
import { AchievementRules } from './achievement-rules.service.js';
import { AchievementsController } from './achievements.controller.js';
import { AdminAchievementsController } from './admin-achievements.controller.js';
import { AdminAchievementsService } from './admin-achievements.service.js';
import { CertifiableAchievementsService } from './certifiable-achievements.service.js';
import { MeAchievementsController } from './me-achievements.controller.js';
import { MyAchievementsService } from './my-achievements.service.js';
import { PublicAchievementsService } from './public-achievements.service.js';
import { AchievementRefsService } from './achievement-refs.service.js';

/** Achievements: submitted by members through the shared review, or recorded by admins (ADR 0028). */
@Module({
  imports: [
    StatisticsSignalModule,
    AccessControlModule,
    AuditModule,
    MembersModule,
    ProjectsModule,
    StorageModule,
    SubmissionsModule,
  ],
  controllers: [
    AchievementsController,
    MeAchievementsController,
    AdminAchievementsController,
  ],
  providers: [
    AchievementRefsService,
    AchievementAdapter,
    AchievementRules,
    MyAchievementsService,
    AdminAchievementsService,
    PublicAchievementsService,
    CertifiableAchievementsService,
  ],
  exports: [
    AchievementRefsService,
    PublicAchievementsService,
    CertifiableAchievementsService,
  ],
})
export class AchievementsModule {}
