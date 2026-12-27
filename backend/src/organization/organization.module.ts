import { Module } from '@nestjs/common';
import { AuditModule } from '../audit/audit.module.js';
import { MembersModule } from '../members/members.module.js';
import { OrganizationListsService } from './lists/organization-lists.service.js';
import { OrganizationChangesService } from './organization-changes.service.js';
import { OrganizationController } from './organization.controller.js';
import { PositionHistoryService } from './positions/position-history.service.js';
import { PositionsService } from './positions/positions.service.js';
import { CommitteeController } from './public/committee.controller.js';
import { CommitteeService } from './public/committee.service.js';
import { SessionsService } from './sessions/sessions.service.js';
import { SessionRefsService } from './sessions/session-refs.service.js';

/** Owns sessions, teams, position titles and positions (schema.md §9, ADR 0026). */
@Module({
  imports: [AuditModule, MembersModule],
  controllers: [OrganizationController, CommitteeController],
  providers: [
    SessionRefsService,
    OrganizationChangesService,
    OrganizationListsService,
    SessionsService,
    PositionsService,
    PositionHistoryService,
    CommitteeService,
  ],
  exports: [SessionRefsService, PositionHistoryService],
})
export class OrganizationModule {}
