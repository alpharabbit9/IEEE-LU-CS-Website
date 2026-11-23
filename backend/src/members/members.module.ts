import { Module } from '@nestjs/common';
import { AuditModule } from '../audit/audit.module.js';
import { MembersService } from './members.service.js';

/**
 * Internal in this phase: no controller yet (the public directory, admin UI and `/me` arrive in
 * Phases 17–19). Other modules use the exported service, never the Prisma model.
 */
@Module({
  imports: [AuditModule],
  providers: [MembersService],
  exports: [MembersService],
})
export class MembersModule {}
