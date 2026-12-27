import {
  BadRequestException,
  Controller,
  Delete,
  Param,
  ParseUUIDPipe,
  Post,
  UploadedFile,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { RequirePermission } from '../../access-control/decorators/require-permission.decorator.js';
import { EVENT_UPDATE_PERMISSION } from '../../access-control/permission-codes.js';
import { CurrentPrincipal } from '../../auth/decorators/current-principal.decorator.js';
import type { Principal } from '../../auth/principal.js';
import {
  ImageUpload,
  PdfUpload,
  type UploadedBytes,
} from '../../storage/image-upload.decorator.js';
import { AdminEventDto } from '../dto/event.dto.js';
import { EventsScopeGuard } from '../events-scope.guard.js';
import {
  EventFilesService,
  MAX_BANNER_BYTES,
  MAX_REPORT_BYTES,
} from './event-files.service.js';
import { EventSpeakersService } from './event-speakers.service.js';

/** The files of an event. Everything uploaded here is public once the event is. */
@ApiTags('admin: events')
@ApiBearerAuth()
@UseGuards(EventsScopeGuard)
@RequirePermission(EVENT_UPDATE_PERMISSION)
@Controller('admin/events/:id')
export class EventFilesController {
  constructor(
    private readonly files: EventFilesService,
    private readonly speakers: EventSpeakersService,
  ) {}

  @Post('banner')
  @ImageUpload(MAX_BANNER_BYTES)
  @ApiOperation({ summary: 'Upload or replace the banner' })
  @ApiOkResponse({ type: AdminEventDto })
  setBanner(
    @CurrentPrincipal() principal: Principal,
    @Param('id', ParseUUIDPipe) id: string,
    @UploadedFile() file?: UploadedBytes,
  ): Promise<AdminEventDto> {
    return this.files.setBanner(principal, id, bytes(file));
  }

  @Delete('banner')
  @ApiOperation({ summary: 'Remove the banner' })
  @ApiOkResponse({ type: AdminEventDto })
  removeBanner(
    @CurrentPrincipal() principal: Principal,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<AdminEventDto> {
    return this.files.setBanner(principal, id, null);
  }

  @Post('report-file')
  @PdfUpload(MAX_REPORT_BYTES)
  @ApiOperation({ summary: 'Upload or replace the report PDF (EVT-10)' })
  @ApiOkResponse({ type: AdminEventDto })
  setReport(
    @CurrentPrincipal() principal: Principal,
    @Param('id', ParseUUIDPipe) id: string,
    @UploadedFile() file?: UploadedBytes,
  ): Promise<AdminEventDto> {
    return this.files.setReport(principal, id, bytes(file));
  }

  @Delete('report-file')
  @ApiOperation({ summary: 'Remove the report PDF' })
  @ApiOkResponse({ type: AdminEventDto })
  removeReport(
    @CurrentPrincipal() principal: Principal,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<AdminEventDto> {
    return this.files.setReport(principal, id, null);
  }

  @Post('speakers/:speakerId/photo')
  @ImageUpload(MAX_BANNER_BYTES)
  @ApiOperation({ summary: 'Upload or replace the photo of a speaker' })
  @ApiOkResponse({ type: AdminEventDto })
  setSpeakerPhoto(
    @CurrentPrincipal() principal: Principal,
    @Param('id', ParseUUIDPipe) id: string,
    @Param('speakerId', ParseUUIDPipe) speakerId: string,
    @UploadedFile() file?: UploadedBytes,
  ): Promise<AdminEventDto> {
    return this.speakers.setPhoto(principal, id, speakerId, bytes(file));
  }

  @Delete('speakers/:speakerId/photo')
  @ApiOperation({ summary: 'Remove the photo of a speaker' })
  @ApiOkResponse({ type: AdminEventDto })
  removeSpeakerPhoto(
    @CurrentPrincipal() principal: Principal,
    @Param('id', ParseUUIDPipe) id: string,
    @Param('speakerId', ParseUUIDPipe) speakerId: string,
  ): Promise<AdminEventDto> {
    return this.speakers.setPhoto(principal, id, speakerId, null);
  }
}

function bytes(file: UploadedBytes | undefined): Buffer {
  if (!file) throw new BadRequestException('Choose a file to upload.');
  return file.buffer;
}
