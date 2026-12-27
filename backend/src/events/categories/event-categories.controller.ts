import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { RequirePermission } from '../../access-control/decorators/require-permission.decorator.js';
import {
  EVENT_CATEGORY_MANAGE_PERMISSION,
  EVENT_READ_PERMISSION,
} from '../../access-control/permission-codes.js';
import { CurrentPrincipal } from '../../auth/decorators/current-principal.decorator.js';
import type { Principal } from '../../auth/principal.js';
import { ErrorResponseDto } from '../../common/errors/error-response.dto.js';
import {
  CreateCategoryDto,
  MoveDto,
  UpdateCategoryDto,
} from '../dto/event-input.dto.js';
import { AdminCategoryDto } from '../dto/event.dto.js';
import { EventsScopeGuard } from '../events-scope.guard.js';
import { EventCategoriesService } from './event-categories.service.js';

const Taken = () =>
  ApiConflictResponse({
    type: ErrorResponseDto,
    description: 'EVENT_CATEGORY_EXISTS.',
  });

@ApiTags('admin: events')
@ApiBearerAuth()
@UseGuards(EventsScopeGuard)
@Controller('admin/event-categories')
export class EventCategoriesController {
  constructor(private readonly categories: EventCategoriesService) {}

  @Get()
  @RequirePermission(EVENT_READ_PERMISSION)
  @ApiOperation({ summary: 'Every category, retired ones included' })
  @ApiOkResponse({ type: [AdminCategoryDto] })
  list(): Promise<AdminCategoryDto[]> {
    return this.categories.list();
  }

  @Post()
  @RequirePermission(EVENT_CATEGORY_MANAGE_PERMISSION)
  @ApiOperation({ summary: 'Add a category at the end of the list' })
  @ApiCreatedResponse({ type: AdminCategoryDto })
  @Taken()
  create(
    @CurrentPrincipal() principal: Principal,
    @Body() dto: CreateCategoryDto,
  ): Promise<AdminCategoryDto> {
    return this.categories.create(principal, dto);
  }

  @Patch(':id')
  @RequirePermission(EVENT_CATEGORY_MANAGE_PERMISSION)
  @ApiOperation({ summary: 'Rename, describe, retire or bring back' })
  @ApiOkResponse({ type: AdminCategoryDto })
  @Taken()
  update(
    @CurrentPrincipal() principal: Principal,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateCategoryDto,
  ): Promise<AdminCategoryDto> {
    return this.categories.update(principal, id, dto);
  }

  @Post(':id/move')
  @HttpCode(HttpStatus.OK)
  @RequirePermission(EVENT_CATEGORY_MANAGE_PERMISSION)
  @ApiOperation({ summary: 'Move one place; answers with the whole list' })
  @ApiOkResponse({ type: [AdminCategoryDto] })
  move(
    @CurrentPrincipal() principal: Principal,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() { direction }: MoveDto,
  ): Promise<AdminCategoryDto[]> {
    return this.categories.move(principal, id, direction);
  }
}
