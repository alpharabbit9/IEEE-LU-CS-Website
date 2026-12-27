import { Module } from '@nestjs/common';
import { MeNotificationsController } from './me-notifications.controller.js';
import { NotificationService } from './notification.service.js';

@Module({
  controllers: [MeNotificationsController],
  providers: [NotificationService],
  exports: [NotificationService],
})
export class NotificationsModule {}
