import { Module } from '@nestjs/common';
import { AccessControlModule } from '../../access-control/access-control.module.js';
import { AuditModule } from '../../audit/audit.module.js';
import { StorageModule } from '../../storage/storage.module.js';
import { AdminPartnersController } from './admin-partners.controller.js';
import { PartnerCardsService } from './partner-cards.service.js';
import { PartnersQueryService } from './partners-query.service.js';
import { PublicPartnersController } from './partners.controller.js';
import { PartnersService } from './partners.service.js';

@Module({
  imports: [AccessControlModule, AuditModule, StorageModule],
  controllers: [PublicPartnersController, AdminPartnersController],
  providers: [PartnersService, PartnersQueryService, PartnerCardsService],
  exports: [PartnerCardsService],
})
export class PartnersModule {}
