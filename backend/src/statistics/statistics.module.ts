import { Module } from '@nestjs/common';
import { AccessControlModule } from '../access-control/access-control.module.js';
import { AuditModule } from '../audit/audit.module.js';
import { AchievementsModule } from '../content/achievements/achievements.module.js';
import { ProjectsModule } from '../content/projects/projects.module.js';
import { PublicationsModule } from '../content/publications/publications.module.js';
import { EventsModule } from '../events/events.module.js';
import { MembersModule } from '../members/members.module.js';
import { StatisticsSignalModule } from './statistics-signal.js';
import {
  AdminStatisticsController,
  PublicStatisticsController,
} from './statistics.controller.js';
import { StatisticsService } from './statistics.service.js';

/** Impact numbers; owns no table, only the setting that says which are shown (ADR 0037). */
@Module({
  imports: [
    AccessControlModule,
    AuditModule,
    StatisticsSignalModule,
    MembersModule,
    EventsModule,
    ProjectsModule,
    PublicationsModule,
    AchievementsModule,
  ],
  controllers: [PublicStatisticsController, AdminStatisticsController],
  providers: [StatisticsService],
})
export class StatisticsModule {}
