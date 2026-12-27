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
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiBearerAuth,
  ApiBody,
  ApiConsumes,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { RequirePermission } from '../../access-control/decorators/require-permission.decorator.js';
import { PARTNER_MANAGE_PERMISSION } from '../../access-control/permission-codes.js';
import { CurrentPrincipal } from '../../auth/decorators/current-principal.decorator.js';
import type { Principal } from '../../auth/principal.js';
import { ErrorResponseDto } from '../../common/errors/error-response.dto.js';
import { ListPartnersQueryDto } from './dto/list-partners.query.js';
import {
  ArchivePartnerDto,
  CreatePartnerDto,
  MovePartnerDto,
  UpdatePartnerDto,
} from './dto/partner-input.dto.js';
import { AdminPartnerDto, AdminPartnerListDto } from './dto/partner.dto.js';
import { PartnersQueryService } from './partners-query.service.js';
import { MAX_LOGO_BYTES, PartnersService } from './partners.service.js';

const error = (status: HttpStatus, description: string) =>
  ApiResponse({ status, type: ErrorResponseDto, description });

const NOT_FOUND = error(HttpStatus.NOT_FOUND, 'NOT_FOUND — no such partner.');
const INVALID = error(HttpStatus.BAD_REQUEST, 'VALIDATION_ERROR.');

/**
 * Partner administration (SPO-01, SPO-04). `partner.manage` opens it; a Department Admin is then
 * held to the Sponsors and Collaborations sections they were given (ROLE-02, ADR 0013 §1).
 */
@ApiTags('admin: partners')
@ApiBearerAuth()
@RequirePermission(PARTNER_MANAGE_PERMISSION)
@Controller('admin/partners')
@error(HttpStatus.UNAUTHORIZED, 'UNAUTHENTICATED.')
@error(
  HttpStatus.FORBIDDEN,
  'INSUFFICIENT_PERMISSION, or RESOURCE_OUTSIDE_ADMIN_SCOPE for another section.',
)
export class AdminPartnersController {
  constructor(
    private readonly partners: PartnersService,
    private readonly query: PartnersQueryService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Partners in the caller’s sections' })
  @ApiOkResponse({ type: AdminPartnerListDto })
  @INVALID
  list(
    @CurrentPrincipal() principal: Principal,
    @Query() query: ListPartnersQueryDto,
  ): Promise<AdminPartnerListDto> {
    return this.query.listForAdmin(principal, query);
  }

  @Post()
  @ApiOperation({ summary: 'Add a partner; its logo is uploaded separately' })
  @ApiCreatedResponse({ type: AdminPartnerDto })
  @INVALID
  create(
    @CurrentPrincipal() principal: Principal,
    @Body() dto: CreatePartnerDto,
  ): Promise<AdminPartnerDto> {
    return this.partners.create(principal, dto);
  }

  @Patch(':id')
  @ApiOperation({
    summary: 'Change a partner',
    description: '`endDate: null` makes a past partner current again.',
  })
  @ApiOkResponse({ type: AdminPartnerDto })
  @INVALID
  @NOT_FOUND
  update(
    @CurrentPrincipal() principal: Principal,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdatePartnerDto,
  ): Promise<AdminPartnerDto> {
    return this.partners.update(principal, id, dto);
  }

  @Post(':id/move')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Move one place among partners of the same type' })
  @ApiOkResponse({ type: AdminPartnerDto })
  @NOT_FOUND
  move(
    @CurrentPrincipal() principal: Principal,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() { direction }: MovePartnerDto,
  ): Promise<AdminPartnerDto> {
    return this.partners.move(principal, id, direction);
  }

  @Post(':id/archive')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'End the partnership; it stays listed as past' })
  @ApiOkResponse({ type: AdminPartnerDto })
  @INVALID
  @NOT_FOUND
  archive(
    @CurrentPrincipal() principal: Principal,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() { endDate }: ArchivePartnerDto,
  ): Promise<AdminPartnerDto> {
    return this.partners.archive(principal, id, endDate);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Remove from the website; can be restored' })
  @ApiNoContentResponse()
  @NOT_FOUND
  remove(
    @CurrentPrincipal() principal: Principal,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<void> {
    return this.partners.remove(principal, id);
  }

  @Post(':id/restore')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Undo a removal' })
  @ApiOkResponse({ type: AdminPartnerDto })
  @NOT_FOUND
  restore(
    @CurrentPrincipal() principal: Principal,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<AdminPartnerDto> {
    return this.partners.restore(principal, id);
  }

  @Post(':id/logo')
  @HttpCode(HttpStatus.OK)
  @UseInterceptors(
    FileInterceptor('file', { limits: { fileSize: MAX_LOGO_BYTES, files: 1 } }),
  )
  @ApiOperation({
    summary: 'Upload or replace the logo',
    description:
      'multipart/form-data with one `file`: PNG, JPEG or WebP, at most 2 MB. The type is read from the content; the picture is re-encoded without metadata.',
  })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['file'],
      properties: { file: { type: 'string', format: 'binary' } },
    },
  })
  @ApiOkResponse({ type: AdminPartnerDto })
  @error(
    HttpStatus.BAD_REQUEST,
    'VALIDATION_ERROR (no file) or UNSUPPORTED_IMAGE.',
  )
  @error(HttpStatus.PAYLOAD_TOO_LARGE, 'PAYLOAD_TOO_LARGE — over 2 MB.')
  @error(HttpStatus.SERVICE_UNAVAILABLE, 'STORAGE_UNAVAILABLE.')
  @NOT_FOUND
  setLogo(
    @CurrentPrincipal() principal: Principal,
    @Param('id', ParseUUIDPipe) id: string,
    // Multer's file, reduced to the one part that is trusted: the bytes.
    @UploadedFile() file: { buffer: Buffer } | undefined,
  ): Promise<AdminPartnerDto> {
    if (!file) throw new BadRequestException('Choose a picture to upload.');
    return this.partners.setLogo(principal, id, file.buffer);
  }

  @Delete(':id/logo')
  @ApiOperation({ summary: 'Remove the logo' })
  @ApiOkResponse({ type: AdminPartnerDto })
  @NOT_FOUND
  removeLogo(
    @CurrentPrincipal() principal: Principal,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<AdminPartnerDto> {
    return this.partners.removeLogo(principal, id);
  }
}
