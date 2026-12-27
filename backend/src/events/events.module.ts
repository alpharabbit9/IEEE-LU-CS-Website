import { StatisticsSignalModule } from '../statistics/statistics-signal.js';
import { Module } from '@nestjs/common';
import { AccessControlModule } from '../access-control/access-control.module.js';
import { PartnersModule } from '../archive/partners/partners.module.js';
import { AlbumLinksModule } from '../archive/gallery/links/album-links.service.js';
import { AuditModule } from '../audit/audit.module.js';
import { MembersModule } from '../members/members.module.js';
import { EmailModule } from '../notifications/email/email.module.js';
import { StorageModule } from '../storage/storage.module.js';
import { AdminEventsQueryService } from './admin/admin-events-query.service.js';
import { AdminEventsController } from './admin/admin-events.controller.js';
import { EventFilesController } from './admin/event-files.controller.js';
import { EventFilesService } from './admin/event-files.service.js';
import { EventSpeakersService } from './admin/event-speakers.service.js';
import { EventsService } from './admin/events.service.js';
import { EventCategoriesController } from './categories/event-categories.controller.js';
import { EventCategoriesService } from './categories/event-categories.service.js';
import { EventRefsService } from './event-refs.service.js';
import { EventChangesService } from './event-changes.service.js';
import { PublicEventsController } from './public/public-events.controller.js';
import { MemberParticipationsService } from './participations/member-participations.service.js';
import { CertifiableParticipationsService } from './participations/certifiable-participations.service.js';
import { ParticipationsController } from './participations/participations.controller.js';
import { ParticipationsService } from './participations/participations.service.js';
import { PublicParticipantsService } from './participations/public-participants.service.js';
import { AdminRegistrationsController } from './registrations/admin-registrations.controller.js';
import { AdminRegistrationsService } from './registrations/admin-registrations.service.js';
import { RegistrationsController } from './registrations/registrations.controller.js';
import { RegistrationsService } from './registrations/registrations.service.js';
import { PublicEventsService } from './public/public-events.service.js';

/** Events, their categories, speakers, partner links, registrations and participations (ADR 0021, 0024, 0025). */
@Module({
  imports: [
    StatisticsSignalModule,
    AccessControlModule,
    AuditModule,
    StorageModule,
    MembersModule,
    PartnersModule,
    EmailModule,
    AlbumLinksModule,
  ],
  controllers: [
    PublicEventsController,
    AdminEventsController,
    EventFilesController,
    EventCategoriesController,
    RegistrationsController,
    AdminRegistrationsController,
    ParticipationsController,
  ],
  providers: [
    PublicEventsService,
    EventRefsService,
    AdminEventsQueryService,
    EventsService,
    EventSpeakersService,
    EventFilesService,
    EventCategoriesService,
    EventChangesService,
    RegistrationsService,
    AdminRegistrationsService,
    ParticipationsService,
    PublicParticipantsService,
    MemberParticipationsService,
    CertifiableParticipationsService,
  ],
  exports: [
    MemberParticipationsService,
    CertifiableParticipationsService,
    EventRefsService,
  ],
})
export class EventsModule {}
