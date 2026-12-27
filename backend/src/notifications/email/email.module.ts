import { Module } from '@nestjs/common';
import { EmailService } from './email.service.js';

/** `NotificationService` joins in Phase 28 (RD-19). */
@Module({
  providers: [EmailService],
  exports: [EmailService],
})
export class EmailModule {}
