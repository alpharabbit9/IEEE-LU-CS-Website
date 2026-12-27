import {
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { CurrentPrincipal } from '../../auth/decorators/current-principal.decorator.js';
import type { Principal } from '../../auth/principal.js';
import { NotificationListDto } from './notification.dto.js';
import { NotificationService } from './notification.service.js';

@ApiTags('me')
@ApiBearerAuth()
@Controller('me/notifications')
export class MeNotificationsController {
  constructor(private readonly notifications: NotificationService) {}

  @Get()
  @ApiOperation({ summary: 'My latest notifications (SUB-04)' })
  @ApiOkResponse({ type: NotificationListDto })
  list(
    @CurrentPrincipal() { userId }: Principal,
  ): Promise<NotificationListDto> {
    return this.notifications.latest(userId);
  }

  @Post('read')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Mark all of mine as read' })
  @ApiNoContentResponse()
  readAll(@CurrentPrincipal() { userId }: Principal): Promise<void> {
    return this.notifications.markRead(userId);
  }

  @Post(':id/read')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Mark one of mine as read' })
  @ApiNoContentResponse()
  read(
    @CurrentPrincipal() { userId }: Principal,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<void> {
    return this.notifications.markRead(userId, id);
  }
}
