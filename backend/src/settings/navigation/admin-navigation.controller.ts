import {
  Body,
  Controller,
  Delete,
  Get,
  HttpStatus,
  Param,
  Patch,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { RequirePermission } from '../../access-control/decorators/require-permission.decorator.js';
import { SETTINGS_MANAGE_PERMISSION } from '../../access-control/permission-codes.js';
import { CurrentPrincipal } from '../../auth/decorators/current-principal.decorator.js';
import type { Principal } from '../../auth/principal.js';
import { ErrorResponseDto } from '../../common/errors/error-response.dto.js';
import { AdminNavigationDto } from './dto/admin-navigation.dto.js';
import {
  CreateNavigationItemDto,
  NavigationItemParamsDto,
  ReorderNavigationDto,
  UpdateNavigationItemDto,
} from './dto/navigation-input.dto.js';
import { NavigationLocationQueryDto } from './dto/public-navigation.dto.js';
import { NavigationQueryService } from './navigation-query.service.js';
import { NavigationService } from './navigation.service.js';

const error = (status: HttpStatus, description: string) =>
  ApiResponse({ status, type: ErrorResponseDto, description });

const TREE = 'The whole menu (header or footer) as it now is.';

/** Header and footer links: Super Admin only (ADM-07, FOOT-01). */
@ApiTags('admin: navigation')
@ApiBearerAuth()
@RequirePermission(SETTINGS_MANAGE_PERMISSION)
@Controller('admin/navigation')
@error(HttpStatus.UNAUTHORIZED, 'UNAUTHENTICATED.')
@error(
  HttpStatus.FORBIDDEN,
  'INSUFFICIENT_PERMISSION — needs settings.manage (Super Admin).',
)
@error(HttpStatus.BAD_REQUEST, 'VALIDATION_ERROR.')
export class AdminNavigationController {
  constructor(
    private readonly navigation: NavigationService,
    private readonly query: NavigationQueryService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Every item of one menu, hidden ones included' })
  @ApiOkResponse({ type: AdminNavigationDto })
  list(
    @Query() { location }: NavigationLocationQueryDto,
  ): Promise<AdminNavigationDto> {
    return this.query.adminTree(location);
  }

  @Post()
  @ApiOperation({
    summary: 'Add an item',
    description: 'Added at the end of its level.',
  })
  @ApiCreatedResponse({ type: AdminNavigationDto, description: TREE })
  @error(
    HttpStatus.UNPROCESSABLE_ENTITY,
    'NAVIGATION_PARENT_INVALID, NAVIGATION_DEPTH_EXCEEDED, NAVIGATION_URL_REQUIRED or UNKNOWN_PERMISSION.',
  )
  create(
    @CurrentPrincipal() principal: Principal,
    @Body() dto: CreateNavigationItemDto,
  ): Promise<AdminNavigationDto> {
    return this.navigation.create(principal, dto);
  }

  @Put('order')
  @ApiOperation({ summary: 'Reorder one level of a menu' })
  @ApiOkResponse({ type: AdminNavigationDto, description: TREE })
  @error(HttpStatus.UNPROCESSABLE_ENTITY, 'NAVIGATION_ORDER_MISMATCH.')
  reorder(
    @CurrentPrincipal() principal: Principal,
    @Body() dto: ReorderNavigationDto,
  ): Promise<AdminNavigationDto> {
    return this.navigation.reorder(principal, dto);
  }

  @Patch(':id')
  @ApiOperation({
    summary: 'Edit, move, hide or show an item',
    description:
      'Only the fields sent change. isVisible=false hides the item and its children.',
  })
  @ApiOkResponse({ type: AdminNavigationDto, description: TREE })
  @error(HttpStatus.NOT_FOUND, 'NOT_FOUND.')
  @error(
    HttpStatus.UNPROCESSABLE_ENTITY,
    'NAVIGATION_CYCLE, NAVIGATION_PARENT_INVALID, NAVIGATION_DEPTH_EXCEEDED, NAVIGATION_URL_REQUIRED or UNKNOWN_PERMISSION.',
  )
  update(
    @CurrentPrincipal() principal: Principal,
    @Param() { id }: NavigationItemParamsDto,
    @Body() dto: UpdateNavigationItemDto,
  ): Promise<AdminNavigationDto> {
    return this.navigation.update(principal, id, dto);
  }

  @Delete(':id')
  @ApiOperation({
    summary: 'Delete an item without sub-items',
    description:
      'The audit log keeps what it was. To keep it for later, hide it instead.',
  })
  @ApiOkResponse({ type: AdminNavigationDto, description: TREE })
  @error(HttpStatus.NOT_FOUND, 'NOT_FOUND.')
  @error(HttpStatus.UNPROCESSABLE_ENTITY, 'NAVIGATION_ITEM_HAS_CHILDREN.')
  remove(
    @CurrentPrincipal() principal: Principal,
    @Param() { id }: NavigationItemParamsDto,
  ): Promise<AdminNavigationDto> {
    return this.navigation.remove(principal, id);
  }
}
