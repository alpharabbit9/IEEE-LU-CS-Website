import { Module } from '@nestjs/common';
import { CertificatesModule } from '../../certificates/certificates.module.js';
import { AchievementsModule } from '../../content/achievements/achievements.module.js';
import { EventsModule } from '../../events/events.module.js';
import { OrganizationModule } from '../../organization/organization.module.js';
import { MemberDirectoryService } from './directory.service.js';
import {
  AlumniController,
  PublicMembersController,
} from './members.controller.js';

/**
 * The public pages about members. Its own module because it reads from events and the committee,
 * which themselves depend on `MembersModule` (ADR 0026 §5).
 */
@Module({
  imports: [
    EventsModule,
    OrganizationModule,
    AchievementsModule,
    CertificatesModule,
  ],
  controllers: [PublicMembersController, AlumniController],
  providers: [MemberDirectoryService],
})
export class PublicMembersModule {}
