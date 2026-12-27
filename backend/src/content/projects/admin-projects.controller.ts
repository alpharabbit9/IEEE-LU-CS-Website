import {
  Body,
  Controller,
  Get,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Put,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { RequirePermission } from '../../access-control/decorators/require-permission.decorator.js';
import { SUBMISSION_REVIEW_PERMISSION } from '../../access-control/permission-codes.js';
import { CurrentPrincipal } from '../../auth/decorators/current-principal.decorator.js';
import type { Principal } from '../../auth/principal.js';
import { ErrorResponseDto } from '../../common/errors/error-response.dto.js';
import { AdminProjectsService } from './admin-projects.service.js';
import { ProjectInputDto } from './dto/project-input.dto.js';
import { ProjectRecordDto } from './dto/project.dto.js';

@ApiTags('admin: projects')
@ApiBearerAuth()
@ApiResponse({
  status: HttpStatus.FORBIDDEN,
  type: ErrorResponseDto,
  description: 'INSUFFICIENT_PERMISSION or RESOURCE_OUTSIDE_ADMIN_SCOPE.',
})
@Controller('admin/projects')
export class AdminProjectsController {
  constructor(private readonly projects: AdminProjectsService) {}

  @Get(':id')
  @RequirePermission(SUBMISSION_REVIEW_PERMISSION)
  @ApiOperation({ summary: 'A project as its reviewer sees it' })
  @ApiOkResponse({ type: ProjectRecordDto })
  get(
    @CurrentPrincipal() principal: Principal,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<ProjectRecordDto> {
    return this.projects.get(principal, id);
  }

  @Put(':id')
  @RequirePermission(SUBMISSION_REVIEW_PERMISSION)
  @ApiOperation({ summary: 'Edit before or after publishing; logged (SUB-05)' })
  @ApiOkResponse({ type: ProjectRecordDto })
  @ApiResponse({
    status: HttpStatus.UNPROCESSABLE_ENTITY,
    type: ErrorResponseDto,
    description: 'SUBMISSION_LOCKED: it is with its author, or closed.',
  })
  update(
    @CurrentPrincipal() principal: Principal,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ProjectInputDto,
  ): Promise<ProjectRecordDto> {
    return this.projects.update(principal, id, dto);
  }
}
