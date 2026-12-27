import { StatisticsSignalModule } from '../statistics/statistics-signal.js';
import { Module } from '@nestjs/common';
import { AuditModule } from '../audit/audit.module.js';
import { AuthModule } from '../auth/auth.module.js';
import { MembersModule } from '../members/members.module.js';
import { EmailModule } from '../notifications/email/email.module.js';
import { AdminApplicationsController } from './admin-applications.controller.js';
import { ApplicationReviewService } from './application-review.service.js';
import { ApplicationsController } from './applications.controller.js';
import { ApplicationsService } from './applications.service.js';

/** Owns `applications` (plan.md Phase 14, ADR 0016). */
@Module({
  imports: [
    StatisticsSignalModule,
    AuditModule,
    AuthModule,
    MembersModule,
    EmailModule,
  ],
  controllers: [ApplicationsController, AdminApplicationsController],
  providers: [ApplicationsService, ApplicationReviewService],
})
export class ApplicationsModule {}
