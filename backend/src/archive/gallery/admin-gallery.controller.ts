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
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { RequirePermission } from '../../access-control/decorators/require-permission.decorator.js';
import { GALLERY_MANAGE_PERMISSION } from '../../access-control/permission-codes.js';
import { CurrentPrincipal } from '../../auth/decorators/current-principal.decorator.js';
import type { Principal } from '../../auth/principal.js';
import { ErrorResponseDto } from '../../common/errors/error-response.dto.js';
import { GALLERY_UPLOAD_THROTTLE } from '../../common/throttling/profiles.js';
import { EventRefsService } from '../../events/event-refs.service.js';
import { AlbumsService } from './albums.service.js';
import {
  AddPhotoDto,
  AddVideoDto,
  AdminAlbumsQueryDto,
  CreateAlbumDto,
  EventSearchDto,
  OrderItemsDto,
  RequestUploadsDto,
  SetCoverDto,
  UpdateAlbumDto,
  UpdateItemDto,
} from './dto/gallery-input.dto.js';
import {
  AdminAlbumDto,
  AdminAlbumListDto,
  AdminItemDto,
  EventOptionDto,
  UploadTicketsDto,
} from './dto/gallery.dto.js';
import { GalleryScopeGuard } from './gallery-scope.guard.js';
import { ItemsService } from './items.service.js';

const error = (status: HttpStatus, description: string) =>
  ApiResponse({ status, type: ErrorResponseDto, description });
const NOT_FOUND = error(HttpStatus.NOT_FOUND, 'NOT_FOUND.');
const INVALID = error(HttpStatus.BAD_REQUEST, 'VALIDATION_ERROR.');
const TAKEN = error(
  HttpStatus.CONFLICT,
  'EVENT_ALBUM_EXISTS — the event has an album.',
);
const Id = () => Param('id', ParseUUIDPipe);

/** Gallery administration (GAL-05): a Department Admin needs the GALLERY section (ROLE-02). */
@ApiTags('admin: gallery')
@ApiBearerAuth()
@RequirePermission(GALLERY_MANAGE_PERMISSION)
@UseGuards(GalleryScopeGuard)
@Controller('admin/gallery')
@error(HttpStatus.UNAUTHORIZED, 'UNAUTHENTICATED.')
@error(
  HttpStatus.FORBIDDEN,
  'INSUFFICIENT_PERMISSION, or RESOURCE_OUTSIDE_ADMIN_SCOPE.',
)
export class AdminGalleryController {
  constructor(
    private readonly albums: AlbumsService,
    private readonly items: ItemsService,
    private readonly events: EventRefsService,
  ) {}

  @Get('event-options')
  @ApiOperation({ summary: 'Events an album can belong to' })
  @ApiOkResponse({ type: [EventOptionDto] })
  eventOptions(@Query() { search }: EventSearchDto): Promise<EventOptionDto[]> {
    return this.events.options(search);
  }

  @Get('albums')
  @ApiOperation({ summary: 'Albums, empty ones included' })
  @ApiOkResponse({ type: AdminAlbumListDto })
  @INVALID
  list(@Query() query: AdminAlbumsQueryDto): Promise<AdminAlbumListDto> {
    return this.albums.list(query);
  }

  @Post('albums')
  @ApiOperation({ summary: 'Add an album; visitors see it once it is filled' })
  @ApiCreatedResponse({ type: AdminAlbumDto })
  @INVALID
  @TAKEN
  create(
    @CurrentPrincipal() principal: Principal,
    @Body() dto: CreateAlbumDto,
  ): Promise<AdminAlbumDto> {
    return this.albums.create(principal, dto);
  }

  @Get('albums/:id')
  @ApiOkResponse({ type: AdminAlbumDto })
  @NOT_FOUND
  get(@Id() id: string): Promise<AdminAlbumDto> {
    return this.albums.get(id);
  }

  @Patch('albums/:id')
  @ApiOkResponse({ type: AdminAlbumDto })
  @INVALID
  @NOT_FOUND
  @TAKEN
  update(
    @CurrentPrincipal() principal: Principal,
    @Id() id: string,
    @Body() dto: UpdateAlbumDto,
  ): Promise<AdminAlbumDto> {
    return this.albums.update(principal, id, dto);
  }

  @Delete('albums/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Take off the website; can be restored' })
  @ApiNoContentResponse()
  @NOT_FOUND
  remove(
    @CurrentPrincipal() principal: Principal,
    @Id() id: string,
  ): Promise<void> {
    return this.albums.remove(principal, id);
  }

  @Post('albums/:id/restore')
  @HttpCode(HttpStatus.OK)
  @ApiOkResponse({ type: AdminAlbumDto })
  @NOT_FOUND
  @TAKEN
  restore(
    @CurrentPrincipal() principal: Principal,
    @Id() id: string,
  ): Promise<AdminAlbumDto> {
    return this.albums.restore(principal, id);
  }

  @Put('albums/:id/cover')
  @ApiOkResponse({ type: AdminAlbumDto })
  @NOT_FOUND
  setCover(
    @CurrentPrincipal() principal: Principal,
    @Id() id: string,
    @Body() { itemId }: SetCoverDto,
  ): Promise<AdminAlbumDto> {
    return this.albums.setCover(principal, id, itemId);
  }

  @Put('albums/:id/order')
  @ApiOkResponse({ type: AdminAlbumDto })
  @INVALID
  @NOT_FOUND
  order(
    @CurrentPrincipal() principal: Principal,
    @Id() id: string,
    @Body() { itemIds }: OrderItemsDto,
  ): Promise<AdminAlbumDto> {
    return this.items.order(principal, id, itemIds);
  }

  @Post('albums/:id/uploads')
  @ApiOperation({
    summary: 'Step 1 of 3: addresses to send photos to',
    description:
      'Step 2: `PUT` each file (PNG, JPEG or WebP, at most 15 MB) to its `url`. Step 3: `POST albums/:id/photos` with its `uploadId`.',
  })
  @ApiCreatedResponse({ type: UploadTicketsDto })
  @NOT_FOUND
  @error(HttpStatus.UNPROCESSABLE_ENTITY, 'GALLERY_ALBUM_FULL.')
  @error(HttpStatus.SERVICE_UNAVAILABLE, 'STORAGE_UNAVAILABLE.')
  requestUploads(
    @Id() id: string,
    @Body() { count }: RequestUploadsDto,
  ): Promise<UploadTicketsDto> {
    return this.items.requestUploads(id, count);
  }

  @Delete('albums/:id/uploads/:uploadId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Forget an upload that was cancelled' })
  @ApiNoContentResponse()
  @NOT_FOUND
  cancelUpload(
    @Id() id: string,
    @Param('uploadId', ParseUUIDPipe) uploadId: string,
  ): Promise<void> {
    return this.items.cancelUpload(id, uploadId);
  }

  @Post('albums/:id/photos')
  @Throttle(GALLERY_UPLOAD_THROTTLE)
  @ApiOperation({
    summary: 'Step 3 of 3: check what arrived and show it',
    description:
      'The picture is re-encoded without metadata. Safe to repeat with the same `uploadId`.',
  })
  @ApiCreatedResponse({ type: AdminItemDto })
  @error(HttpStatus.BAD_REQUEST, 'VALIDATION_ERROR or UNSUPPORTED_IMAGE.')
  @error(HttpStatus.PAYLOAD_TOO_LARGE, 'PAYLOAD_TOO_LARGE — over 15 MB.')
  @error(
    HttpStatus.UNPROCESSABLE_ENTITY,
    'UPLOAD_NOT_FOUND or GALLERY_ALBUM_FULL.',
  )
  @NOT_FOUND
  addPhoto(
    @CurrentPrincipal() principal: Principal,
    @Id() id: string,
    @Body() dto: AddPhotoDto,
  ): Promise<AdminItemDto> {
    return this.items.addPhoto(principal, id, dto);
  }

  @Post('albums/:id/videos')
  @ApiOperation({ summary: 'Add a video from YouTube or Vimeo (GAL-02)' })
  @ApiCreatedResponse({ type: AdminItemDto })
  @INVALID
  @NOT_FOUND
  addVideo(
    @CurrentPrincipal() principal: Principal,
    @Id() id: string,
    @Body() dto: AddVideoDto,
  ): Promise<AdminItemDto> {
    return this.items.addVideo(principal, id, dto);
  }

  @Patch('items/:id')
  @ApiOkResponse({ type: AdminItemDto })
  @INVALID
  @NOT_FOUND
  updateItem(
    @CurrentPrincipal() principal: Principal,
    @Id() id: string,
    @Body() dto: UpdateItemDto,
  ): Promise<AdminItemDto> {
    return this.items.update(principal, id, dto);
  }

  @Delete('items/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse()
  @NOT_FOUND
  removeItem(
    @CurrentPrincipal() principal: Principal,
    @Id() id: string,
  ): Promise<void> {
    return this.items.remove(principal, id);
  }

  @Post('items/:id/restore')
  @HttpCode(HttpStatus.OK)
  @ApiOkResponse({ type: AdminItemDto })
  @NOT_FOUND
  restoreItem(
    @CurrentPrincipal() principal: Principal,
    @Id() id: string,
  ): Promise<AdminItemDto> {
    return this.items.restore(principal, id);
  }
}
