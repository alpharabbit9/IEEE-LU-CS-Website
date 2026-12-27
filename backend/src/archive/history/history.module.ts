import { Module } from '@nestjs/common';
import { AccessControlModule } from '../../access-control/access-control.module.js';
import { AuditModule } from '../../audit/audit.module.js';
import { AchievementsModule } from '../../content/achievements/achievements.module.js';
import { ProjectsModule } from '../../content/projects/projects.module.js';
import { PublicationsModule } from '../../content/publications/publications.module.js';
import { EventsModule } from '../../events/events.module.js';
import { OrganizationModule } from '../../organization/organization.module.js';
import { StorageModule } from '../../storage/storage.module.js';
import { AdminHistoryController } from './admin-history.controller.js';
import { HistoryLinksService } from './history-links.service.js';
import { HistoryController } from './history.controller.js';
import { HistoryService } from './history.service.js';
import { PublicHistoryService } from './public-history.service.js';

/** The chapter's timeline; it points at records of other modules (ADR 0036). */
@Module({
  imports: [
    AccessControlModule,
    AuditModule,
    EventsModule,
    OrganizationModule,
    ProjectsModule,
    AchievementsModule,
    PublicationsModule,
    StorageModule,
  ],
  controllers: [HistoryController, AdminHistoryController],
  providers: [HistoryService, HistoryLinksService, PublicHistoryService],
})
export class HistoryModule {}
