import { Module } from '@nestjs/common';
import { AdminManagementPolicy } from './admin-management.policy.js';
import { PermissionsGuard } from './permissions.guard.js';
import { ScopeService } from './scope.service.js';

/**
 * Authorization: role → permission → scope. `PermissionsGuard` is exported rather than registered
 * here so `AppModule` can order the global guards explicitly.
 */
@Module({
  providers: [PermissionsGuard, ScopeService, AdminManagementPolicy],
  exports: [PermissionsGuard, ScopeService, AdminManagementPolicy],
})
export class AccessControlModule {}
