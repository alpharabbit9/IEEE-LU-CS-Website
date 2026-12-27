import { Module } from '@nestjs/common';
import { AccessControlModule } from '../../access-control/access-control.module.js';
import { MembersModule } from '../../members/members.module.js';
import { StorageModule } from '../../storage/storage.module.js';
import { SubmissionsModule } from '../../submissions/submissions.module.js';
import { PeopleModule } from '../people/people.module.js';
import { AdminPublicationsController } from './admin-publications.controller.js';
import { AdminPublicationsService } from './admin-publications.service.js';
import { MePublicationsController } from './me-publications.controller.js';
import { MyPublicationsService } from './my-publications.service.js';
import { PublicationWriter } from './publication-writer.service.js';
import { PublicationAdapter } from './publication.adapter.js';
import { PublicationsController } from './publications.controller.js';
import { PublicPublicationsService } from './public-publications.service.js';
import { PublicationRefsService } from './publication-refs.service.js';

/** Publications by members and their co-authors, published through the shared review (ADR 0034). */
@Module({
  imports: [
    AccessControlModule,
    MembersModule,
    PeopleModule,
    StorageModule,
    SubmissionsModule,
  ],
  controllers: [
    PublicationsController,
    MePublicationsController,
    AdminPublicationsController,
  ],
  providers: [
    PublicationRefsService,
    PublicationAdapter,
    PublicationWriter,
    MyPublicationsService,
    AdminPublicationsService,
    PublicPublicationsService,
  ],
  exports: [PublicationRefsService],
})
export class PublicationsModule {}
