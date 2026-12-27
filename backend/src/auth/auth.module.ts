import { Module } from '@nestjs/common';
import { AccessControlModule } from '../access-control/access-control.module.js';
import { MembersModule } from '../members/members.module.js';
import { AccountsController } from './accounts.controller.js';
import { AccountsService } from './accounts.service.js';
import { AdminAccountsController } from './admin-accounts/admin-accounts.controller.js';
import { AdminAccountsService } from './admin-accounts/admin-accounts.service.js';
import { JwtAuthGuard } from './jwt-auth.guard.js';
import { JwtVerifierService } from './jwt-verifier.service.js';
import { MeSessionController } from './me-session.controller.js';
import { PrincipalService } from './principal.service.js';
import { AccountProvisioningService } from './provisioning/account-provisioning.service.js';
import { SupabaseAdminService } from './supabase-admin.service.js';

/**
 * Authentication: verify the Supabase token, resolve the principal from PostgreSQL, expose it,
 * create accounts for roster members (ADR 0006), and provision and manage admin accounts (ADR 0008).
 * Admin accounts live here because they combine the identity provider with the members and access
 * control modules; this module already depends on both, so no cycle appears. `JwtAuthGuard` is exported rather than registered
 * here, so `AppModule` can fix the order of the global guards explicitly (throttle → authenticate →
 * authorize).
 */
@Module({
  imports: [MembersModule, AccessControlModule],
  controllers: [
    MeSessionController,
    AccountsController,
    AdminAccountsController,
  ],
  providers: [
    JwtVerifierService,
    PrincipalService,
    JwtAuthGuard,
    SupabaseAdminService,
    AccountsService,
    AccountProvisioningService,
    AdminAccountsService,
  ],
  exports: [JwtAuthGuard, PrincipalService, AccountProvisioningService],
})
export class AuthModule {}
