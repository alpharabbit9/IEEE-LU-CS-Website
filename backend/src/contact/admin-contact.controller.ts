import {
  Body,
  Controller,
  Get,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Query,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { RequirePermission } from '../access-control/decorators/require-permission.decorator.js';
import { CONTACT_MANAGE_PERMISSION } from '../access-control/permission-codes.js';
import { CurrentPrincipal } from '../auth/decorators/current-principal.decorator.js';
import type { Principal } from '../auth/principal.js';
import { ErrorResponseDto } from '../common/errors/error-response.dto.js';
import { ContactInboxService } from './contact-inbox.service.js';
import {
  AdminContactMessageDto,
  AdminContactMessageListDto,
  ChangeContactMessageStatusDto,
  ListContactMessagesQueryDto,
} from './dto/admin-contact-message.dto.js';

const error = (status: HttpStatus, description: string) =>
  ApiResponse({ status, type: ErrorResponseDto, description });

@ApiTags('admin: contact messages')
@ApiBearerAuth()
@RequirePermission(CONTACT_MANAGE_PERMISSION)
@Controller('admin/contact-messages')
@error(HttpStatus.UNAUTHORIZED, 'UNAUTHENTICATED.')
@error(HttpStatus.FORBIDDEN, 'INSUFFICIENT_PERMISSION.')
@error(HttpStatus.BAD_REQUEST, 'VALIDATION_ERROR.')
export class AdminContactController {
  constructor(private readonly inbox: ContactInboxService) {}

  @Get()
  @ApiOperation({ summary: 'Messages from the contact form, newest first' })
  @ApiOkResponse({ type: AdminContactMessageListDto })
  list(
    @Query() query: ListContactMessagesQueryDto,
  ): Promise<AdminContactMessageListDto> {
    return this.inbox.list(query);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Mark a message as new, read, resolved or spam' })
  @ApiOkResponse({ type: AdminContactMessageDto })
  @error(HttpStatus.NOT_FOUND, 'NOT_FOUND — no such message.')
  changeStatus(
    @CurrentPrincipal() principal: Principal,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() { status }: ChangeContactMessageStatusDto,
  ): Promise<AdminContactMessageDto> {
    return this.inbox.changeStatus(principal, id, status);
  }
}
