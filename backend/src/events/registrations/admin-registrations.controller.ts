import {
  Body,
  Controller,
  Get,
  Header,
  Param,
  ParseUUIDPipe,
  Put,
  Query,
  StreamableFile,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiProduces,
  ApiTags,
} from '@nestjs/swagger';
import { RequirePermission } from '../../access-control/decorators/require-permission.decorator.js';
import {
  EVENT_REGISTRATION_READ_PERMISSION,
  EVENT_UPDATE_PERMISSION,
} from '../../access-control/permission-codes.js';
import { CurrentPrincipal } from '../../auth/decorators/current-principal.decorator.js';
import type { Principal } from '../../auth/principal.js';
import { ErrorResponseDto } from '../../common/errors/error-response.dto.js';
import { AdminEventDto } from '../dto/event.dto.js';
import { EventsScopeGuard } from '../events-scope.guard.js';
import { AdminRegistrationsService } from './admin-registrations.service.js';
import {
  RegistrationListDto,
  RegistrationSettingsDto,
  RegistrationsQueryDto,
} from './registration.dto.js';

@ApiTags('admin: event registrations')
@ApiBearerAuth()
@UseGuards(EventsScopeGuard)
@Controller('admin/events/:id')
@ApiForbiddenResponse({
  type: ErrorResponseDto,
  description: 'INSUFFICIENT_PERMISSION or RESOURCE_OUTSIDE_ADMIN_SCOPE.',
})
@ApiNotFoundResponse({ type: ErrorResponseDto, description: 'NOT_FOUND.' })
export class AdminRegistrationsController {
  constructor(private readonly registrations: AdminRegistrationsService) {}

  @Put('registration')
  @RequirePermission(EVENT_UPDATE_PERMISSION)
  @ApiOperation({ summary: 'Set dates, capacity and fields of registration' })
  @ApiOkResponse({ type: AdminEventDto })
  configure(
    @CurrentPrincipal() principal: Principal,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: RegistrationSettingsDto,
  ): Promise<AdminEventDto> {
    return this.registrations.configure(principal, id, dto);
  }

  @Get('registrations')
  @RequirePermission(EVENT_REGISTRATION_READ_PERMISSION)
  @ApiOperation({ summary: 'Who registered' })
  @ApiOkResponse({ type: RegistrationListDto })
  list(
    @Param('id', ParseUUIDPipe) id: string,
    @Query() query: RegistrationsQueryDto,
  ): Promise<RegistrationListDto> {
    return this.registrations.list(id, query);
  }

  @Get('registrations/export')
  @RequirePermission(EVENT_REGISTRATION_READ_PERMISSION)
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Everyone registered as a CSV file (EVT-17)' })
  @ApiProduces('text/csv')
  async export(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<StreamableFile> {
    const { fileName, csv } = await this.registrations.export(id);
    // Slugs are plain ASCII words and hyphens, so the name needs no escaping.
    return new StreamableFile(Buffer.from(csv, 'utf8'), {
      type: 'text/csv; charset=utf-8',
      disposition: `attachment; filename="${fileName}"`,
    });
  }
}
