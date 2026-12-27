import { Body, Controller, Get, Header, HttpStatus, Put } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { RequirePermission } from '../../access-control/decorators/require-permission.decorator.js';
import { SETTINGS_MANAGE_PERMISSION } from '../../access-control/permission-codes.js';
import { CurrentPrincipal } from '../../auth/decorators/current-principal.decorator.js';
import { Public } from '../../auth/decorators/public.decorator.js';
import type { Principal } from '../../auth/principal.js';
import { ErrorResponseDto } from '../../common/errors/error-response.dto.js';
import { PUBLIC_CACHE } from '../../common/http/public-cache.js';
import {
  AdminHomeSectionsDto,
  HiddenSectionsDto,
  UpdateHomeSectionsDto,
} from './home-sections.dto.js';
import { HomeSectionsService } from './home-sections.service.js';

const error = (status: HttpStatus, description: string) =>
  ApiResponse({ status, type: ErrorResponseDto, description });

@ApiTags('home')
@Public()
@Controller('home/sections')
export class PublicHomeSectionsController {
  constructor(private readonly sections: HomeSectionsService) {}

  @Get()
  @Header('Cache-Control', PUBLIC_CACHE)
  @ApiOperation({ summary: 'Sections of Home that are switched off (ADM-07)' })
  @ApiOkResponse({ type: HiddenSectionsDto })
  get(): Promise<HiddenSectionsDto> {
    return this.sections.getPublic();
  }
}

/** Website settings are Super Admin only (prd.md §3.4, ADM-07). */
@ApiTags('admin: settings')
@ApiBearerAuth()
@RequirePermission(SETTINGS_MANAGE_PERMISSION)
@Controller('admin/settings/home-sections')
@error(HttpStatus.UNAUTHORIZED, 'UNAUTHENTICATED.')
@error(
  HttpStatus.FORBIDDEN,
  'INSUFFICIENT_PERMISSION — needs settings.manage (Super Admin).',
)
export class AdminHomeSectionsController {
  constructor(private readonly sections: HomeSectionsService) {}

  @Get()
  @ApiOperation({ summary: 'Every section of Home and whether it is shown' })
  @ApiOkResponse({ type: AdminHomeSectionsDto })
  get(): Promise<AdminHomeSectionsDto> {
    return this.sections.getForAdmin();
  }

  @Put()
  @ApiOperation({ summary: 'Choose which sections are hidden. Audited.' })
  @ApiOkResponse({ type: AdminHomeSectionsDto })
  @error(HttpStatus.BAD_REQUEST, 'VALIDATION_ERROR — an unknown section.')
  update(
    @CurrentPrincipal() principal: Principal,
    @Body() dto: UpdateHomeSectionsDto,
  ): Promise<AdminHomeSectionsDto> {
    return this.sections.update(principal, dto);
  }
}
