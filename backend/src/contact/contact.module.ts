import { Module } from '@nestjs/common';
import { AuditModule } from '../audit/audit.module.js';
import { MembersModule } from '../members/members.module.js';
import { EmailModule } from '../notifications/email/email.module.js';
import { SettingsModule } from '../settings/settings.module.js';
import { AdminContactController } from './admin-contact.controller.js';
import { ContactInboxService } from './contact-inbox.service.js';
import { ContactController } from './contact.controller.js';
import { ContactService } from './contact.service.js';

/** Owns `contact_messages` (plan.md Phase 13, ADR 0015). */
@Module({
  imports: [AuditModule, MembersModule, EmailModule, SettingsModule],
  controllers: [ContactController, AdminContactController],
  providers: [ContactService, ContactInboxService],
})
export class ContactModule {}
