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
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnprocessableEntityResponse,
} from '@nestjs/swagger';
import { RequirePermission } from '../../access-control/decorators/require-permission.decorator.js';
import {
  EVENT_ARCHIVE_PERMISSION,
  EVENT_CREATE_PERMISSION,
  EVENT_PUBLISH_PERMISSION,
  EVENT_READ_PERMISSION,
  EVENT_UPDATE_PERMISSION,
} from '../../access-control/permission-codes.js';
import { CurrentPrincipal } from '../../auth/decorators/current-principal.decorator.js';
import type { Principal } from '../../auth/principal.js';
import { ErrorResponseDto } from '../../common/errors/error-response.dto.js';
import {
  CreateEventDto,
  MoveDto,
  SpeakerInputDto,
  UpdateEventDto,
} from '../dto/event-input.dto.js';
import {
  AdminEventsQueryDto,
  MemberOptionsQueryDto,
} from '../dto/event-query.dto.js';
import {
  AdminEventDto,
  AdminEventListDto,
  EventOptionsDto,
  MemberOptionDto,
} from '../dto/event.dto.js';
import { EventsScopeGuard } from '../events-scope.guard.js';
import { AdminEventsQueryService } from './admin-events-query.service.js';
import { EventSpeakersService } from './event-speakers.service.js';
import { EventsService } from './events.service.js';

const NeedsVenue = () =>
  ApiUnprocessableEntityResponse({
    type: ErrorResponseDto,
    description: 'EVENT_VENUE_REQUIRED for a published event.',
  });

/** Event administration. A Department Admin needs the EVENTS section on every route (ROLE-02). */
@ApiTags('admin: events')
@ApiBearerAuth()
@UseGuards(EventsScopeGuard)
@Controller('admin/events')
@ApiForbiddenResponse({
  type: ErrorResponseDto,
  description: 'INSUFFICIENT_PERMISSION or RESOURCE_OUTSIDE_ADMIN_SCOPE.',
})
@ApiNotFoundResponse({ type: ErrorResponseDto, description: 'NOT_FOUND.' })
export class AdminEventsController {
  constructor(
    private readonly query: AdminEventsQueryService,
    private readonly events: EventsService,
    private readonly speakers: EventSpeakersService,
  ) {}

  @Get()
  @RequirePermission(EVENT_READ_PERMISSION)
  @ApiOperation({ summary: 'Events with search, filters and sorting' })
  @ApiOkResponse({ type: AdminEventListDto })
  list(@Query() query: AdminEventsQueryDto): Promise<AdminEventListDto> {
    return this.query.list(query);
  }

  @Get('options')
  @RequirePermission(EVENT_READ_PERMISSION)
  @ApiOperation({ summary: 'What the event form can choose from' })
  @ApiOkResponse({ type: EventOptionsDto })
  options(): Promise<EventOptionsDto> {
    return this.query.options();
  }

  @Get('member-options')
  @RequirePermission(EVENT_UPDATE_PERMISSION)
  @ApiOperation({ summary: 'Up to ten members whose name contains the text' })
  @ApiOkResponse({ type: [MemberOptionDto] })
  memberOptions(
    @Query() { search }: MemberOptionsQueryDto,
  ): Promise<MemberOptionDto[]> {
    return this.query.memberOptions(search);
  }

  @Get(':id')
  @RequirePermission(EVENT_READ_PERMISSION)
  @ApiOperation({ summary: 'One event, archived ones included' })
  @ApiOkResponse({ type: AdminEventDto })
  get(@Param('id', ParseUUIDPipe) id: string): Promise<AdminEventDto> {
    return this.query.get(id);
  }

  @Post()
  @RequirePermission(EVENT_CREATE_PERMISSION)
  @ApiOperation({ summary: 'Add an event as a draft' })
  @ApiCreatedResponse({ type: AdminEventDto })
  create(
    @CurrentPrincipal() principal: Principal,
    @Body() dto: CreateEventDto,
  ): Promise<AdminEventDto> {
    return this.events.create(principal, dto);
  }

  @Patch(':id')
  @RequirePermission(EVENT_UPDATE_PERMISSION)
  @ApiOperation({ summary: 'Change an event; its slug stays' })
  @ApiOkResponse({ type: AdminEventDto })
  @NeedsVenue()
  update(
    @CurrentPrincipal() principal: Principal,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateEventDto,
  ): Promise<AdminEventDto> {
    return this.events.update(principal, id, dto);
  }

  @Post(':id/publish')
  @HttpCode(HttpStatus.OK)
  @RequirePermission(EVENT_PUBLISH_PERMISSION)
  @ApiOperation({ summary: 'Show the event to everyone' })
  @ApiOkResponse({ type: AdminEventDto })
  @NeedsVenue()
  publish(
    @CurrentPrincipal() principal: Principal,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<AdminEventDto> {
    return this.events.publish(principal, id);
  }

  @Post(':id/unpublish')
  @HttpCode(HttpStatus.OK)
  @RequirePermission(EVENT_PUBLISH_PERMISSION)
  @ApiOperation({ summary: 'Take the event back to draft' })
  @ApiOkResponse({ type: AdminEventDto })
  unpublish(
    @CurrentPrincipal() principal: Principal,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<AdminEventDto> {
    return this.events.unpublish(principal, id);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @RequirePermission(EVENT_ARCHIVE_PERMISSION)
  @ApiOperation({ summary: 'Archive the event; it can be restored' })
  @ApiNoContentResponse()
  archive(
    @CurrentPrincipal() principal: Principal,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<void> {
    return this.events.archive(principal, id);
  }

  @Post(':id/restore')
  @HttpCode(HttpStatus.OK)
  @RequirePermission(EVENT_ARCHIVE_PERMISSION)
  @ApiOperation({ summary: 'Bring an archived event back as a draft' })
  @ApiOkResponse({ type: AdminEventDto })
  restore(
    @CurrentPrincipal() principal: Principal,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<AdminEventDto> {
    return this.events.restore(principal, id);
  }

  @Post(':id/speakers')
  @RequirePermission(EVENT_UPDATE_PERMISSION)
  @ApiOperation({ summary: 'Add a speaker: a member or a guest (EVT-08)' })
  @ApiCreatedResponse({ type: AdminEventDto })
  addSpeaker(
    @CurrentPrincipal() principal: Principal,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: SpeakerInputDto,
  ): Promise<AdminEventDto> {
    return this.speakers.add(principal, id, dto);
  }

  @Put(':id/speakers/:speakerId')
  @RequirePermission(EVENT_UPDATE_PERMISSION)
  @ApiOperation({ summary: 'Replace the details of a speaker' })
  @ApiOkResponse({ type: AdminEventDto })
  updateSpeaker(
    @CurrentPrincipal() principal: Principal,
    @Param('id', ParseUUIDPipe) id: string,
    @Param('speakerId', ParseUUIDPipe) speakerId: string,
    @Body() dto: SpeakerInputDto,
  ): Promise<AdminEventDto> {
    return this.speakers.update(principal, id, speakerId, dto);
  }

  @Post(':id/speakers/:speakerId/move')
  @HttpCode(HttpStatus.OK)
  @RequirePermission(EVENT_UPDATE_PERMISSION)
  @ApiOperation({ summary: 'Move a speaker one place' })
  @ApiOkResponse({ type: AdminEventDto })
  moveSpeaker(
    @CurrentPrincipal() principal: Principal,
    @Param('id', ParseUUIDPipe) id: string,
    @Param('speakerId', ParseUUIDPipe) speakerId: string,
    @Body() { direction }: MoveDto,
  ): Promise<AdminEventDto> {
    return this.speakers.move(principal, id, speakerId, direction);
  }

  @Delete(':id/speakers/:speakerId')
  @RequirePermission(EVENT_UPDATE_PERMISSION)
  @ApiOperation({ summary: 'Take a speaker off the event' })
  @ApiOkResponse({ type: AdminEventDto })
  removeSpeaker(
    @CurrentPrincipal() principal: Principal,
    @Param('id', ParseUUIDPipe) id: string,
    @Param('speakerId', ParseUUIDPipe) speakerId: string,
  ): Promise<AdminEventDto> {
    return this.speakers.remove(principal, id, speakerId);
  }
}
