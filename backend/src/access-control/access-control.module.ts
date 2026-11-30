import { Module } from '@nestjs/common';
import { AuditModule } from '../audit/audit.module.js';
import { AdminManagementPolicy } from './admin-management.policy.js';
import { AdminScopeService } from './admin-scope.service.js';
import { ContentDomainsController } from './content-domains.controller.js';
import { PermissionCatalogService } from './permission-catalog.service.js';
import { PermissionsGuard } from './permissions.guard.js';
import { RoleAssignmentService } from './role-assignment.service.js';
import { ScopeService } from './scope.service.js';

/**
 * Authorization: role → permission → scope, and the role assignments behind it.
 * `PermissionsGuard` is exported rather than registered here so `AppModule` can order the global
 * guards explicitly.
 */
@Module({
  imports: [AuditModule],
  controllers: [ContentDomainsController],
  providers: [
    PermissionsGuard,
    ScopeService,
    AdminManagementPolicy,
    RoleAssignmentService,
    AdminScopeService,
    PermissionCatalogService,
  ],
  exports: [
    PermissionsGuard,
    ScopeService,
    AdminManagementPolicy,
    RoleAssignmentService,
    AdminScopeService,
    PermissionCatalogService,
  ],
})
export class AccessControlModule {}
