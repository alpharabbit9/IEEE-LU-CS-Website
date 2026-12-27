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
  ImageUpload,
  type UploadedBytes,
} from '../../storage/image-upload.decorator.js';
import { ProjectInputDto } from './dto/project-input.dto.js';
import { MyProjectDto, ProjectOptionDto } from './dto/project.dto.js';
import { MAX_COVER_BYTES, MyProjectsService } from './my-projects.service.js';
import { ProjectLinksService } from './project-links.service.js';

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
@Controller('me/projects')
export class MeProjectsController {
  constructor(
    private readonly projects: MyProjectsService,
    private readonly links: ProjectLinksService,
  ) {}

  @Post()
  @ApiOperation({ summary: 'Start a draft (INN-01)' })
  @ApiCreatedResponse({ type: MyProjectDto })
  create(
    @CurrentPrincipal() principal: Principal,
    @Body() dto: ProjectInputDto,
  ): Promise<MyProjectDto> {
    return this.projects.create(principal, dto);
  }

  @Get('options')
  @ApiOperation({ summary: 'Published projects I worked on, for a link' })
  @ApiOkResponse({ type: [ProjectOptionDto] })
  options(
    @CurrentPrincipal() principal: Principal,
  ): Promise<ProjectOptionDto[]> {
    return this.links.options(principal.memberId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'One of mine' })
  @ApiOkResponse({ type: MyProjectDto })
  get(
    @CurrentPrincipal() principal: Principal,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<MyProjectDto> {
    return this.projects.get(principal, id);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Change my draft, or one that came back' })
  @ApiOkResponse({ type: MyProjectDto })
  update(
    @CurrentPrincipal() principal: Principal,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ProjectInputDto,
  ): Promise<MyProjectDto> {
    return this.projects.update(principal, id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Discard a draft that was never submitted' })
  @ApiNoContentResponse()
  discard(
    @CurrentPrincipal() principal: Principal,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<void> {
    return this.projects.discard(principal, id);
  }

  @Post(':id/cover')
  @ApiOperation({ summary: 'Set the cover picture' })
  @ApiOkResponse({ type: MyProjectDto })
  @ImageUpload(MAX_COVER_BYTES)
  setCover(
    @CurrentPrincipal() principal: Principal,
    @Param('id', ParseUUIDPipe) id: string,
    @UploadedFile() file: UploadedBytes | undefined,
  ): Promise<MyProjectDto> {
    return this.projects.setCover(principal, id, bytesOf(file));
  }

  @Delete(':id/cover')
  @ApiOperation({ summary: 'Remove the cover picture' })
  @ApiOkResponse({ type: MyProjectDto })
  removeCover(
    @CurrentPrincipal() principal: Principal,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<MyProjectDto> {
    return this.projects.setCover(principal, id, null);
  }
}

function bytesOf(file: UploadedBytes | undefined): Buffer {
  if (!file) throw new BadRequestException('Choose a file to upload.');
  return file.buffer;
}
