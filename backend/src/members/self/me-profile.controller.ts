import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  HttpStatus,
  Patch,
  Post,
  UploadedFile,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { CurrentPrincipal } from '../../auth/decorators/current-principal.decorator.js';
import type { Principal } from '../../auth/principal.js';
import { ErrorResponseDto } from '../../common/errors/error-response.dto.js';
import {
  ImageUpload,
  type UploadedBytes,
} from '../../storage/image-upload.decorator.js';
import { SelfMemberDto, UpdateMyProfileDto } from '../dto/self-member.dto.js';
import {
  MAX_PHOTO_BYTES,
  MemberPhotoService,
} from '../member-photo.service.js';
import { MyProfileService } from './profile.service.js';

@ApiTags('me')
@ApiBearerAuth()
@Controller('me/profile')
@ApiResponse({
  status: HttpStatus.UNAUTHORIZED,
  type: ErrorResponseDto,
  description: 'UNAUTHENTICATED.',
})
export class MeProfileController {
  constructor(
    private readonly profile: MyProfileService,
    private readonly photos: MemberPhotoService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'My own member record' })
  @ApiOkResponse({ type: SelfMemberDto })
  get(@CurrentPrincipal() { memberId }: Principal): Promise<SelfMemberDto> {
    return this.profile.get(memberId);
  }

  @Patch()
  @ApiOperation({
    summary: 'Change what members control themselves (MEM-19)',
    description:
      'Any other field, such as a name or a status, is refused with 400 (MEM-20).',
  })
  @ApiOkResponse({ type: SelfMemberDto })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    type: ErrorResponseDto,
    description: 'VALIDATION_ERROR.',
  })
  update(
    @CurrentPrincipal() { memberId }: Principal,
    @Body() dto: UpdateMyProfileDto,
  ): Promise<SelfMemberDto> {
    return this.profile.update(memberId, dto);
  }

  @Post('photo')
  @ApiOperation({ summary: 'Upload or replace my photo' })
  @ApiOkResponse({ type: SelfMemberDto })
  @ImageUpload(MAX_PHOTO_BYTES)
  async setPhoto(
    @CurrentPrincipal() { memberId }: Principal,
    @UploadedFile() file: UploadedBytes | undefined,
  ): Promise<SelfMemberDto> {
    if (!file) throw new BadRequestException('Choose a picture to upload.');
    await this.photos.set(memberId, file.buffer);
    return this.profile.get(memberId);
  }

  @Delete('photo')
  @ApiOperation({ summary: 'Remove my photo' })
  @ApiOkResponse({ type: SelfMemberDto })
  async removePhoto(
    @CurrentPrincipal() { memberId }: Principal,
  ): Promise<SelfMemberDto> {
    await this.photos.remove(memberId);
    return this.profile.get(memberId);
  }
}
