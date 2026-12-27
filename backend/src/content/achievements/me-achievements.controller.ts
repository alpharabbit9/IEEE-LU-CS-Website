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
  Put,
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
import { CurrentPrincipal } from '../../auth/decorators/current-principal.decorator.js';
import type { Principal } from '../../auth/principal.js';
import { ErrorResponseDto } from '../../common/errors/error-response.dto.js';
import {
  DocumentUpload,
  type UploadedBytes,
} from '../../storage/image-upload.decorator.js';
import {
  AchievementInputDto,
  AchievementVisibilityDto,
} from './dto/achievement-input.dto.js';
import { MyAchievementDto } from './dto/achievement.dto.js';
import {
  MAX_PROOF_BYTES,
  MyAchievementsService,
} from './my-achievements.service.js';

@ApiTags('me')
@ApiBearerAuth()
@ApiResponse({
  status: HttpStatus.NOT_FOUND,
  type: ErrorResponseDto,
  description: 'NOT_FOUND, also when it belongs to someone else.',
})
@ApiResponse({
  status: HttpStatus.UNPROCESSABLE_ENTITY,
  type: ErrorResponseDto,
  description: 'SUBMISSION_LOCKED: it is with the reviewers or decided.',
})
@Controller('me/achievements')
export class MeAchievementsController {
  constructor(private readonly achievements: MyAchievementsService) {}

  @Post()
  @ApiOperation({ summary: 'Start a draft (ACH-02)' })
  @ApiCreatedResponse({ type: MyAchievementDto })
  create(
    @CurrentPrincipal() principal: Principal,
    @Body() dto: AchievementInputDto,
  ): Promise<MyAchievementDto> {
    return this.achievements.create(principal, dto);
  }

  @Get(':id')
  @ApiOperation({ summary: 'One of mine' })
  @ApiOkResponse({ type: MyAchievementDto })
  get(
    @CurrentPrincipal() principal: Principal,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<MyAchievementDto> {
    return this.achievements.get(principal, id);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Change my draft, or one that came back' })
  @ApiOkResponse({ type: MyAchievementDto })
  update(
    @CurrentPrincipal() principal: Principal,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: AchievementInputDto,
  ): Promise<MyAchievementDto> {
    return this.achievements.update(principal, id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Discard a draft that was never submitted' })
  @ApiNoContentResponse()
  discard(
    @CurrentPrincipal() principal: Principal,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<void> {
    return this.achievements.discard(principal, id);
  }

  @Post(':id/proof')
  @ApiOperation({ summary: 'Attach a proof file, for reviewers only (ACH-04)' })
  @ApiOkResponse({ type: MyAchievementDto })
  @DocumentUpload(MAX_PROOF_BYTES)
  setProof(
    @CurrentPrincipal() principal: Principal,
    @Param('id', ParseUUIDPipe) id: string,
    @UploadedFile() file: UploadedBytes | undefined,
  ): Promise<MyAchievementDto> {
    if (!file) throw new BadRequestException('Choose a file to upload.');
    return this.achievements.setProof(principal, id, file.buffer);
  }

  @Delete(':id/proof')
  @ApiOperation({ summary: 'Remove my proof file' })
  @ApiOkResponse({ type: MyAchievementDto })
  removeProof(
    @CurrentPrincipal() principal: Principal,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<MyAchievementDto> {
    return this.achievements.setProof(principal, id, null);
  }

  @Patch(':id/visibility')
  @ApiOperation({ summary: 'Show or hide it on the website (PRIV-04)' })
  @ApiOkResponse({ type: MyAchievementDto })
  setVisibility(
    @CurrentPrincipal() principal: Principal,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() { isPublic }: AchievementVisibilityDto,
  ): Promise<MyAchievementDto> {
    return this.achievements.setVisibility(principal, id, isPublic);
  }
}
