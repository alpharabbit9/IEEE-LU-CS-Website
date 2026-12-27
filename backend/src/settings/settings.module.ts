import { Module } from '@nestjs/common';
import { AccessControlModule } from '../access-control/access-control.module.js';
import { AuditModule } from '../audit/audit.module.js';
import {
  AdminAboutController,
  PublicAboutController,
} from './about/about.controller.js';
import { AboutService } from './about/about.service.js';
import { AdminSettingsController } from './admin-settings.controller.js';
import {
  AdminHomeSectionsController,
  PublicHomeSectionsController,
} from './home/home-sections.controller.js';
import { HomeSectionsService } from './home/home-sections.service.js';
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
    PublicAboutController,
    AdminAboutController,
    PublicHomeSectionsController,
    AdminHomeSectionsController,
  ],
  providers: [
    SiteSettingsService,
    NavigationQueryService,
    NavigationService,
    AboutService,
    HomeSectionsService,
  ],
  exports: [SiteSettingsService],
})
export class SettingsModule {}
