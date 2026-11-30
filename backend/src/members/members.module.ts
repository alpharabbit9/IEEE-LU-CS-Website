import { Module } from '@nestjs/common';
import { AuditModule } from '../audit/audit.module.js';
import { AccountDirectoryService } from './account-directory.service.js';
import { MemberAccountsService } from './member-accounts.service.js';
import { MemberLookupService } from './member-lookup.service.js';
import { MembersService } from './members.service.js';

/**
 * Internal: no controller yet (the public directory, admin UI and `/me` arrive in Phases 17–19).
 * Other modules use the exported services, never the Prisma model.
 */
@Module({
  imports: [AuditModule],
  providers: [
    MembersService,
    MemberAccountsService,
    AccountDirectoryService,
    MemberLookupService,
  ],
  exports: [
    MembersService,
    MemberAccountsService,
    AccountDirectoryService,
    MemberLookupService,
  ],
})
export class MembersModule {}
