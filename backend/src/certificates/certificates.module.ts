import { Module } from '@nestjs/common';
import { AccessControlModule } from '../access-control/access-control.module.js';
import { AuditModule } from '../audit/audit.module.js';
import { AchievementsModule } from '../content/achievements/achievements.module.js';
import { EventsModule } from '../events/events.module.js';
import { MembersModule } from '../members/members.module.js';
import { NotificationsModule } from '../notifications/in-app/notifications.module.js';
import { SettingsModule } from '../settings/settings.module.js';
import { AdminCertificatesController } from './admin-certificates.controller.js';
import { AdminCertificatesService } from './admin-certificates.service.js';
import { CertificatesController } from './certificates.controller.js';
import { IssueCertificatesService } from './issue-certificates.service.js';
import { MeCertificatesController } from './me-certificates.controller.js';
import { MemberCertificatesService } from './member-certificates.service.js';
import { CertificateLinks } from './render/certificate-links.service.js';
import { CertificatePdfService } from './render/certificate-pdf.service.js';
import { ChapterName } from './render/chapter-name.service.js';
import { VerificationService } from './verification.service.js';

/** Certificates: issue, revoke, verify and draw them (ADR 0030). */
@Module({
  imports: [
    AccessControlModule,
    AuditModule,
    MembersModule,
    EventsModule,
    AchievementsModule,
    NotificationsModule,
    SettingsModule,
  ],
  controllers: [
    CertificatesController,
    MeCertificatesController,
    AdminCertificatesController,
  ],
  providers: [
    IssueCertificatesService,
    AdminCertificatesService,
    MemberCertificatesService,
    VerificationService,
    CertificatePdfService,
    CertificateLinks,
    ChapterName,
  ],
  exports: [MemberCertificatesService],
})
export class CertificatesModule {}
