import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { ThrottlerModule } from '@nestjs/throttler';
import { AccessControlModule } from './access-control/access-control.module.js';
import { PermissionsGuard } from './access-control/permissions.guard.js';
import { ApplicationsModule } from './applications/applications.module.js';
import { GalleryModule } from './archive/gallery/gallery.module.js';
import { HistoryModule } from './archive/history/history.module.js';
import { PartnersModule } from './archive/partners/partners.module.js';
import { AuditModule } from './audit/audit.module.js';
import { AuditLogsModule } from './audit/viewer/audit-logs.module.js';
import { AuthModule } from './auth/auth.module.js';
import { JwtAuthGuard } from './auth/jwt-auth.guard.js';
import { configModuleOptions } from './common/config/config-options.js';
import { EnvironmentVariables } from './common/config/env.validation.js';
import { DatabaseModule } from './common/database/database.module.js';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter.js';
import { HealthModule } from './common/health/health.module.js';
import { LoggingModule } from './common/logging/logging.module.js';
import { ClientThrottlerGuard } from './common/throttling/client-throttler.guard.js';
import { CertificatesModule } from './certificates/certificates.module.js';
import { AchievementsModule } from './content/achievements/achievements.module.js';
import { PostsModule } from './content/posts/posts.module.js';
import { ProjectsModule } from './content/projects/projects.module.js';
import { PublicationsModule } from './content/publications/publications.module.js';
import { ContactModule } from './contact/contact.module.js';
import { EventsModule } from './events/events.module.js';
import { MembersModule } from './members/members.module.js';
import { PublicMembersModule } from './members/public/public-members.module.js';
import { OrganizationModule } from './organization/organization.module.js';
import { NotificationsModule } from './notifications/in-app/notifications.module.js';
import { SettingsModule } from './settings/settings.module.js';
import { StatisticsModule } from './statistics/statistics.module.js';
import { SubmissionsModule } from './submissions/submissions.module.js';

@Module({
  imports: [
    ConfigModule.forRoot(configModuleOptions),
    ThrottlerModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<EnvironmentVariables, true>) => [
        {
          ttl: config.get('THROTTLE_TTL_MS', { infer: true }),
          limit: config.get('THROTTLE_LIMIT', { infer: true }),
        },
      ],
    }),
    LoggingModule,
    DatabaseModule,
    HealthModule,
    AuthModule,
    AccessControlModule,
    AuditModule,
    AuditLogsModule,
    MembersModule,
    SettingsModule,
    PartnersModule,
    ContactModule,
    ApplicationsModule,
    EventsModule,
    OrganizationModule,
    PublicMembersModule,
    NotificationsModule,
    SubmissionsModule,
    AchievementsModule,
    PostsModule,
    ProjectsModule,
    PublicationsModule,
    CertificatesModule,
    GalleryModule,
    HistoryModule,
    StatisticsModule,
  ],
  providers: [
    // Order matters and is fixed here rather than left to module resolution: rate-limit before
    // doing any work, authenticate before authorizing (AGENTS.md §8 pipeline).
    { provide: APP_GUARD, useClass: ClientThrottlerGuard },
    { provide: APP_GUARD, useExisting: JwtAuthGuard },
    { provide: APP_GUARD, useExisting: PermissionsGuard },
    { provide: APP_FILTER, useClass: AllExceptionsFilter },
  ],
})
export class AppModule {}
