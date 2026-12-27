import { StatisticsSignalModule } from '../statistics/statistics-signal.js';
import { Module } from '@nestjs/common';
import { AccessControlModule } from '../access-control/access-control.module.js';
import { AuditModule } from '../audit/audit.module.js';
import { StorageModule } from '../storage/storage.module.js';
import { AccountDirectoryService } from './account-directory.service.js';
import { AdminMembersController } from './admin/admin-members.controller.js';
import { AdminMembersQueryService } from './admin/admin-members-query.service.js';
import { AdminMembersService } from './admin/admin-members.service.js';
import { ApplicantMembersService } from './applicant-members.service.js';
import { MemberAccountsService } from './member-accounts.service.js';
import { AchievementVisibilityService } from './achievement-visibility.service.js';
import { MemberCardsService } from './member-cards.service.js';
import { MemberContactService } from './member-contact.service.js';
import { MemberLookupService } from './member-lookup.service.js';
import { MemberPhotoService } from './member-photo.service.js';
import { MembersService } from './members.service.js';
import { MeProfileController } from './self/me-profile.controller.js';
import { MyProfileService } from './self/profile.service.js';

/**
 * Member records: administration and self-service (ADR 0019). The public pages, which also show
 * positions and events, are in `public/` (ADR 0026 §5). Other modules
 * use the exported services, never the Prisma model.
 */
@Module({
  imports: [
    StatisticsSignalModule,
    AuditModule,
    AccessControlModule,
    StorageModule,
  ],
  controllers: [AdminMembersController, MeProfileController],
  providers: [
    AdminMembersService,
    AdminMembersQueryService,
    MyProfileService,
    MemberPhotoService,
    MembersService,
    MemberAccountsService,
    AccountDirectoryService,
    MemberLookupService,
    MemberCardsService,
    ApplicantMembersService,
    AchievementVisibilityService,
    MemberContactService,
  ],
  exports: [
    MembersService,
    MemberAccountsService,
    AccountDirectoryService,
    MemberLookupService,
    MemberCardsService,
    ApplicantMembersService,
    AchievementVisibilityService,
    MemberContactService,
  ],
})
export class MembersModule {}
