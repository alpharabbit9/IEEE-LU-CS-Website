import { Module } from '@nestjs/common';
import { MembersModule } from '../../members/members.module.js';
import { AuditLogsController } from './audit-logs.controller.js';
import { AuditLogsService } from './audit-logs.service.js';

/**
 * The audit log viewer (plan.md Phase 07). Separate from `AuditModule` because it needs member
 * names, and the members module already depends on `AuditModule` to write its rows: putting the
 * viewer there would create a module cycle (AGENTS.md §6).
 */
@Module({
  imports: [MembersModule],
  controllers: [AuditLogsController],
  providers: [AuditLogsService],
})
export class AuditLogsModule {}
