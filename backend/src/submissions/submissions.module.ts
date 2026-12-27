import { StatisticsSignalModule } from '../statistics/statistics-signal.js';
import { Module } from '@nestjs/common';
import { AccessControlModule } from '../access-control/access-control.module.js';
import { AuditModule } from '../audit/audit.module.js';
import { MembersModule } from '../members/members.module.js';
import { EmailModule } from '../notifications/email/email.module.js';
import { NotificationsModule } from '../notifications/in-app/notifications.module.js';
import { AdminSubmissionsController } from './admin-submissions.controller.js';
import { ContentAdapters } from './content-adapters.service.js';
import { ContentEditingService } from './content-editing.service.js';
import { MeSubmissionsController } from './me-submissions.controller.js';
import { MySubmissionsService } from './my-submissions.service.js';
import { ReviewQueueService } from './review-queue.service.js';
import { SubmissionWorkflowService } from './submission-workflow.service.js';

/**
 * The one review workflow for everything members submit (ADR 0028). It knows no content type: each
 * registers a `ContentAdapter`, so content modules depend on this one and never the other way.
 */
@Module({
  imports: [
    StatisticsSignalModule,
    AccessControlModule,
    AuditModule,
    MembersModule,
    EmailModule,
    NotificationsModule,
  ],
  controllers: [AdminSubmissionsController, MeSubmissionsController],
  providers: [
    ContentAdapters,
    SubmissionWorkflowService,
    MySubmissionsService,
    ReviewQueueService,
    ContentEditingService,
  ],
  exports: [
    ContentAdapters,
    SubmissionWorkflowService,
    ReviewQueueService,
    ContentEditingService,
  ],
})
export class SubmissionsModule {}
