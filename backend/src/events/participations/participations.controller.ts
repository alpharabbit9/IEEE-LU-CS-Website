import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiConflictResponse,
  ApiForbiddenResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { RequirePermission } from '../../access-control/decorators/require-permission.decorator.js';
import { EVENT_PARTICIPATION_MANAGE_PERMISSION } from '../../access-control/permission-codes.js';
import { CurrentPrincipal } from '../../auth/decorators/current-principal.decorator.js';
import type { Principal } from '../../auth/principal.js';
import { ErrorResponseDto } from '../../common/errors/error-response.dto.js';
import { EventsScopeGuard } from '../events-scope.guard.js';
import {
  AddParticipationsDto,
  ChangeParticipationRoleDto,
  ConfirmRegistrationsDto,
  ParticipationListDto,
  ParticipationResultDto,
  ParticipationsQueryDto,
} from './participation.dto.js';
import { ParticipationsService } from './participations.service.js';

const Duplicate = () =>
  ApiConflictResponse({
    type: ErrorResponseDto,
    description: 'EVENT_PARTICIPATION_EXISTS. Nothing was saved.',
  });

@ApiTags('admin: event participations')
@ApiBearerAuth()
@UseGuards(EventsScopeGuard)
@RequirePermission(EVENT_PARTICIPATION_MANAGE_PERMISSION)
@Controller('admin/events/:id/participations')
@ApiForbiddenResponse({
  type: ErrorResponseDto,
  description: 'INSUFFICIENT_PERMISSION or RESOURCE_OUTSIDE_ADMIN_SCOPE.',
})
@ApiNotFoundResponse({ type: ErrorResponseDto, description: 'NOT_FOUND.' })
export class ParticipationsController {
  constructor(private readonly participations: ParticipationsService) {}

  @Get()
  @ApiOperation({ summary: 'Who took part, one row per person and role' })
  @ApiOkResponse({ type: ParticipationListDto })
  list(
    @Param('id', ParseUUIDPipe) id: string,
    @Query() query: ParticipationsQueryDto,
  ): Promise<ParticipationListDto> {
    return this.participations.list(id, query);
  }

  @Post()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Add members or external people, all or nobody' })
  @ApiOkResponse({ type: ParticipationResultDto })
  @Duplicate()
  add(
    @CurrentPrincipal() principal: Principal,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: AddParticipationsDto,
  ): Promise<ParticipationResultDto> {
    return this.participations.add(principal, id, dto);
  }

  @Post('from-registrations')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Confirm that registered people attended (EVT-18)',
    description: 'People who already have the role are skipped and counted.',
  })
  @ApiOkResponse({ type: ParticipationResultDto })
  confirmRegistrations(
    @CurrentPrincipal() principal: Principal,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ConfirmRegistrationsDto,
  ): Promise<ParticipationResultDto> {
    return this.participations.confirmRegistrations(principal, id, dto);
  }

  @Patch('role')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Give several participants another role' })
  @ApiNoContentResponse()
  @Duplicate()
  changeRole(
    @CurrentPrincipal() principal: Principal,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ChangeParticipationRoleDto,
  ): Promise<void> {
    return this.participations.changeRole(principal, id, dto);
  }

  @Delete(':participationId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Take back a wrong confirmation' })
  @ApiNoContentResponse()
  remove(
    @CurrentPrincipal() principal: Principal,
    @Param('id', ParseUUIDPipe) id: string,
    @Param('participationId', ParseUUIDPipe) participationId: string,
  ): Promise<void> {
    return this.participations.remove(principal, id, participationId);
  }
}
