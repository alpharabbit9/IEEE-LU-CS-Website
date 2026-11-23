import { Module } from '@nestjs/common';
import { AuditService } from './audit.service.js';

/** Other modules record through this service; none of them touch `audit_logs` directly. */
@Module({
  providers: [AuditService],
  exports: [AuditService],
})
export class AuditModule {}
