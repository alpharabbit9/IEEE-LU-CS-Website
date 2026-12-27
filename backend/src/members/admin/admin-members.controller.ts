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
import {
  MEMBER_MANAGE_PERMISSION,
  MEMBER_READ_PERMISSION,
  MEMBER_UPDATE_PERMISSION,
} from '../../access-control/permission-codes.js';
import { CurrentPrincipal } from '../../auth/decorators/current-principal.decorator.js';
import type { Principal } from '../../auth/principal.js';
import { ErrorResponseDto } from '../../common/errors/error-response.dto.js';
import {
  ImageUpload,
  type UploadedBytes,
} from '../../storage/image-upload.decorator.js';
import {
  ChangeStatusDto,
  CreateMemberDto,
  ListMembersQueryDto,
  UpdateMemberDto,
} from '../dto/admin-member-input.dto.js';
import { AdminMemberDto, AdminMemberListDto } from '../dto/admin-member.dto.js';
import { RosterFiltersDto } from '../dto/public-member.dto.js';
import { MAX_PHOTO_BYTES } from '../member-photo.service.js';
import { AdminMembersQueryService } from './admin-members-query.service.js';
import { AdminMembersService } from './admin-members.service.js';

const error = (status: HttpStatus, description: string) =>
  ApiResponse({ status, type: ErrorResponseDto, description });

const NOT_FOUND = error(HttpStatus.NOT_FOUND, 'NOT_FOUND.');
const INVALID = error(HttpStatus.BAD_REQUEST, 'VALIDATION_ERROR.');
const TAKEN = error(
  HttpStatus.CONFLICT,
  'EMAIL_ALREADY_REGISTERED, STUDENT_ID_ALREADY_REGISTERED or IEEE_ID_ALREADY_REGISTERED.',
);

/** Executive Admin and above (prd.md §3.4). Responses hold private data; admins only. */
@ApiTags('admin: members')
@ApiBearerAuth()
@Controller('admin/members')
@error(HttpStatus.UNAUTHORIZED, 'UNAUTHENTICATED.')
@error(HttpStatus.FORBIDDEN, 'INSUFFICIENT_PERMISSION.')
export class AdminMembersController {
  constructor(
    private readonly members: AdminMembersService,
    private readonly query: AdminMembersQueryService,
  ) {}

  @Get()
  @RequirePermission(MEMBER_READ_PERMISSION)
  @ApiOperation({ summary: 'Members, with search, filters and sorting' })
  @ApiOkResponse({ type: AdminMemberListDto })
  @INVALID
  list(@Query() query: ListMembersQueryDto): Promise<AdminMemberListDto> {
    return this.query.list(query);
  }

  @Get('filters')
  @RequirePermission(MEMBER_READ_PERMISSION)
  @ApiOperation({ summary: 'Departments and batches to filter by' })
  @ApiOkResponse({ type: RosterFiltersDto })
  filters(): Promise<RosterFiltersDto> {
    return this.query.filters();
  }

  @Get(':id')
  @RequirePermission(MEMBER_READ_PERMISSION)
  @ApiOperation({ summary: 'One member with their status history' })
  @ApiOkResponse({ type: AdminMemberDto })
  @NOT_FOUND
  get(@Param('id', ParseUUIDPipe) id: string): Promise<AdminMemberDto> {
    return this.query.get(id);
  }

  @Post()
  @RequirePermission(MEMBER_MANAGE_PERMISSION)
  @ApiOperation({ summary: 'Add a member record; no account is created' })
  @ApiCreatedResponse({ type: AdminMemberDto })
  @INVALID
  @TAKEN
  async create(
    @CurrentPrincipal() principal: Principal,
    @Body() dto: CreateMemberDto,
  ): Promise<AdminMemberDto> {
    return this.query.get(await this.members.create(principal, dto));
  }

  @Patch(':id')
  @RequirePermission(MEMBER_UPDATE_PERMISSION)
  @ApiOperation({
    summary: 'Change a member’s details',
    description:
      'The page address (slug) never changes, not even with the name.',
  })
  @ApiOkResponse({ type: AdminMemberDto })
  @INVALID
  @NOT_FOUND
  @TAKEN
  @error(
    HttpStatus.UNPROCESSABLE_ENTITY,
    'MEMBER_EMAIL_LINKED — they sign in with this email.',
  )
  async update(
    @CurrentPrincipal() principal: Principal,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateMemberDto,
  ): Promise<AdminMemberDto> {
    await this.members.update(principal, id, dto);
    return this.query.get(id);
  }

  @Post(':id/status')
  @HttpCode(HttpStatus.OK)
  @RequirePermission(MEMBER_MANAGE_PERMISSION)
  @ApiOperation({ summary: 'Change the membership status (ALU-01)' })
  @ApiOkResponse({ type: AdminMemberDto })
  @INVALID
  @NOT_FOUND
  async changeStatus(
    @CurrentPrincipal() principal: Principal,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ChangeStatusDto,
  ): Promise<AdminMemberDto> {
    await this.members.changeStatus(principal, id, dto);
    return this.query.get(id);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @RequirePermission(MEMBER_MANAGE_PERMISSION)
  @ApiOperation({ summary: 'Remove a member; they can be restored' })
  @ApiNoContentResponse()
  @NOT_FOUND
  @error(HttpStatus.UNPROCESSABLE_ENTITY, 'MEMBER_HAS_ADMIN_ROLE.')
  remove(
    @CurrentPrincipal() principal: Principal,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<void> {
    return this.members.remove(principal, id);
  }

  @Post(':id/restore')
  @HttpCode(HttpStatus.OK)
  @RequirePermission(MEMBER_MANAGE_PERMISSION)
  @ApiOperation({ summary: 'Bring back a removed member' })
  @ApiOkResponse({ type: AdminMemberDto })
  @NOT_FOUND
  async restore(
    @CurrentPrincipal() principal: Principal,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<AdminMemberDto> {
    await this.members.restore(principal, id);
    return this.query.get(id);
  }

  @Post(':id/photo')
  @RequirePermission(MEMBER_UPDATE_PERMISSION)
  @ApiOperation({ summary: 'Upload or replace a member’s photo' })
  @ApiOkResponse({ type: AdminMemberDto })
  @ImageUpload(MAX_PHOTO_BYTES)
  @NOT_FOUND
  async setPhoto(
    @CurrentPrincipal() principal: Principal,
    @Param('id', ParseUUIDPipe) id: string,
    @UploadedFile() file: UploadedBytes | undefined,
  ): Promise<AdminMemberDto> {
    if (!file) throw new BadRequestException('Choose a picture to upload.');
    await this.members.setPhoto(principal, id, file.buffer);
    return this.query.get(id);
  }

  @Delete(':id/photo')
  @RequirePermission(MEMBER_UPDATE_PERMISSION)
  @ApiOperation({ summary: 'Remove a member’s photo' })
  @ApiOkResponse({ type: AdminMemberDto })
  @NOT_FOUND
  async removePhoto(
    @CurrentPrincipal() principal: Principal,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<AdminMemberDto> {
    await this.members.removePhoto(principal, id);
    return this.query.get(id);
  }
}
