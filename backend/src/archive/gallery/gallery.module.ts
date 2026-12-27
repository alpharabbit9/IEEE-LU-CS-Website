import { Module } from '@nestjs/common';
import { AccessControlModule } from '../../access-control/access-control.module.js';
import { AuditModule } from '../../audit/audit.module.js';
import { EventsModule } from '../../events/events.module.js';
import { StorageModule } from '../../storage/storage.module.js';
import { AdminGalleryController } from './admin-gallery.controller.js';
import { AlbumChangesService } from './album-changes.service.js';
import { AlbumsService } from './albums.service.js';
import { GalleryController } from './gallery.controller.js';
import { ItemsService } from './items.service.js';
import { PublicGalleryService } from './public-gallery.service.js';

/** Albums of photos and embedded videos (ADR 0035). */
@Module({
  imports: [AccessControlModule, AuditModule, EventsModule, StorageModule],
  controllers: [GalleryController, AdminGalleryController],
  providers: [
    AlbumsService,
    ItemsService,
    AlbumChangesService,
    PublicGalleryService,
  ],
})
export class GalleryModule {}
