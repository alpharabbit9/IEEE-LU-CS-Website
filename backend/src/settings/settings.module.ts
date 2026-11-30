import { Module } from '@nestjs/common';
import { AccessControlModule } from '../access-control/access-control.module.js';
import { AuditModule } from '../audit/audit.module.js';
import { AdminSettingsController } from './admin-settings.controller.js';
import { AdminNavigationController } from './navigation/admin-navigation.controller.js';
import { NavigationQueryService } from './navigation/navigation-query.service.js';
import { NavigationService } from './navigation/navigation.service.js';
import { PublicSettingsController } from './public-settings.controller.js';
import { SiteSettingsService } from './site-settings.service.js';

/** Owns `site_settings` and `navigation_items` (plan.md Phase 08, ADR 0010). */
@Module({
  imports: [AuditModule, AccessControlModule],
  controllers: [
    PublicSettingsController,
    AdminSettingsController,
    AdminNavigationController,
  ],
  providers: [SiteSettingsService, NavigationQueryService, NavigationService],
})
export class SettingsModule {}
