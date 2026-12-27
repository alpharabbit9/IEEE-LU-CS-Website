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
  AboutContentDto,
  AdminAboutContentDto,
  UpdateAboutDto,
} from './about.dto.js';
import { AboutService } from './about.service.js';

const error = (status: HttpStatus, description: string) =>
  ApiResponse({ status, type: ErrorResponseDto, description });

@ApiTags('about')
@Public()
@Controller('about')
export class PublicAboutController {
  constructor(private readonly about: AboutService) {}

  @Get()
  @Header('Cache-Control', PUBLIC_CACHE)
  @ApiOperation({
    summary: 'About page content (ABT-01..03)',
    description: 'Rich-text sections are sanitised HTML; null when empty.',
  })
  @ApiOkResponse({ type: AboutContentDto })
  get(): Promise<AboutContentDto> {
    return this.about.getPublic();
  }
}

/** Website settings are Super Admin only (prd.md §3.4), and About is one of them (NC-14). */
@ApiTags('admin: settings')
@ApiBearerAuth()
@RequirePermission(SETTINGS_MANAGE_PERMISSION)
@Controller('admin/settings/about')
@error(HttpStatus.UNAUTHORIZED, 'UNAUTHENTICATED.')
@error(
  HttpStatus.FORBIDDEN,
  'INSUFFICIENT_PERMISSION — needs settings.manage (Super Admin).',
)
export class AdminAboutController {
  constructor(private readonly about: AboutService) {}

  @Get()
  @ApiOperation({ summary: 'About page content for the editor' })
  @ApiOkResponse({ type: AdminAboutContentDto })
  get(): Promise<AdminAboutContentDto> {
    return this.about.getForAdmin();
  }

  @Put()
  @ApiOperation({
    summary: 'Replace the About page content',
    description: 'Unsafe markup is removed before saving. Audited.',
  })
  @ApiOkResponse({ type: AdminAboutContentDto })
  @error(
    HttpStatus.BAD_REQUEST,
    'VALIDATION_ERROR — a section is too long or an activity is unknown.',
  )
  update(
    @CurrentPrincipal() principal: Principal,
    @Body() dto: UpdateAboutDto,
  ): Promise<AdminAboutContentDto> {
    return this.about.update(principal, dto);
  }
}
