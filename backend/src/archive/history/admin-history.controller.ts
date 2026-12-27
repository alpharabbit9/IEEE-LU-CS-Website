import {
  BadRequestException,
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
  UploadedFile,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { RequirePermission } from '../../access-control/decorators/require-permission.decorator.js';
import { HISTORY_MANAGE_PERMISSION } from '../../access-control/permission-codes.js';
import { CurrentPrincipal } from '../../auth/decorators/current-principal.decorator.js';
import type { Principal } from '../../auth/principal.js';
import { ErrorResponseDto } from '../../common/errors/error-response.dto.js';
import {
  ImageUpload,
  type UploadedBytes,
} from '../../storage/image-upload.decorator.js';
import {
  AdminEntryDto,
  AdminEntryListDto,
  CreateEntryDto,
  EntriesQueryDto,
  LinkOptionDto,
  LinkOptionsQueryDto,
  UpdateEntryDto,
} from './dto/history.dto.js';
import { HistoryLinksService } from './history-links.service.js';
import { HistoryScopeGuard } from './history-scope.guard.js';
import { HistoryService, MAX_ENTRY_IMAGE_BYTES } from './history.service.js';

const error = (status: HttpStatus, description: string) =>
  ApiResponse({ status, type: ErrorResponseDto, description });
const NOT_FOUND = error(HttpStatus.NOT_FOUND, 'NOT_FOUND.');
const INVALID = error(HttpStatus.BAD_REQUEST, 'VALIDATION_ERROR.');
const Id = () => Param('id', ParseUUIDPipe);

/** Entries of the timeline (HIS-04): a Department Admin needs the HISTORY section (ROLE-02). */
@ApiTags('admin: history')
@ApiBearerAuth()
@RequirePermission(HISTORY_MANAGE_PERMISSION)
@UseGuards(HistoryScopeGuard)
@Controller('admin/history')
@error(HttpStatus.UNAUTHORIZED, 'UNAUTHENTICATED.')
@error(
  HttpStatus.FORBIDDEN,
  'INSUFFICIENT_PERMISSION, or RESOURCE_OUTSIDE_ADMIN_SCOPE.',
)
export class AdminHistoryController {
  constructor(
    private readonly history: HistoryService,
    private readonly links: HistoryLinksService,
  ) {}

  @Get()
  @ApiOkResponse({ type: AdminEntryListDto })
  @INVALID
  list(@Query() query: EntriesQueryDto): Promise<AdminEntryListDto> {
    return this.history.list(query);
  }

  @Get('link-options')
  @ApiOperation({ summary: 'Published records an entry can point to (HIS-03)' })
  @ApiOkResponse({ type: [LinkOptionDto] })
  @INVALID
  options(
    @Query() { kind, search }: LinkOptionsQueryDto,
  ): Promise<LinkOptionDto[]> {
    return this.links.options(kind, search);
  }

  @Post()
  @ApiCreatedResponse({ type: AdminEntryDto })
  @INVALID
  create(
    @CurrentPrincipal() principal: Principal,
    @Body() dto: CreateEntryDto,
  ): Promise<AdminEntryDto> {
    return this.history.create(principal, dto);
  }

  @Patch(':id')
  @ApiOkResponse({ type: AdminEntryDto })
  @INVALID
  @NOT_FOUND
  update(
    @CurrentPrincipal() principal: Principal,
    @Id() id: string,
    @Body() dto: UpdateEntryDto,
  ): Promise<AdminEntryDto> {
    return this.history.update(principal, id, dto);
  }

  @Post(':id/image')
  @ImageUpload(MAX_ENTRY_IMAGE_BYTES)
  @ApiOperation({ summary: 'Upload or replace the picture' })
  @ApiOkResponse({ type: AdminEntryDto })
  @NOT_FOUND
  setImage(
    @CurrentPrincipal() principal: Principal,
    @Id() id: string,
    @UploadedFile() file: UploadedBytes | undefined,
  ): Promise<AdminEntryDto> {
    if (!file) throw new BadRequestException('Choose a picture to upload.');
    return this.history.setImage(principal, id, file.buffer);
  }

  @Delete(':id/image')
  @ApiOkResponse({ type: AdminEntryDto })
  @NOT_FOUND
  removeImage(
    @CurrentPrincipal() principal: Principal,
    @Id() id: string,
  ): Promise<AdminEntryDto> {
    return this.history.removeImage(principal, id);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Take off the timeline; can be restored' })
  @ApiNoContentResponse()
  @NOT_FOUND
  remove(
    @CurrentPrincipal() principal: Principal,
    @Id() id: string,
  ): Promise<void> {
    return this.history.remove(principal, id);
  }

  @Post(':id/restore')
  @HttpCode(HttpStatus.OK)
  @ApiOkResponse({ type: AdminEntryDto })
  @NOT_FOUND
  restore(
    @CurrentPrincipal() principal: Principal,
    @Id() id: string,
  ): Promise<AdminEntryDto> {
    return this.history.restore(principal, id);
  }
}
