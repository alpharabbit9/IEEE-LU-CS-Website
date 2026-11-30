import { Body, Controller, Get, HttpStatus, Patch } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { RequirePermission } from '../access-control/decorators/require-permission.decorator.js';
import { SETTINGS_MANAGE_PERMISSION } from '../access-control/permission-codes.js';
import { CurrentPrincipal } from '../auth/decorators/current-principal.decorator.js';
import type { Principal } from '../auth/principal.js';
import { ErrorResponseDto } from '../common/errors/error-response.dto.js';
import { AdminSettingListDto } from './dto/admin-setting.dto.js';
import { UpdateSettingsDto } from './dto/update-settings.dto.js';
import { SiteSettingsService } from './site-settings.service.js';

const error = (status: HttpStatus, description: string) =>
  ApiResponse({ status, type: ErrorResponseDto, description });

/** Website settings: Super Admin only (prd.md §3.4 "Website settings", ADM-07). */
@ApiTags('admin: settings')
@ApiBearerAuth()
@RequirePermission(SETTINGS_MANAGE_PERMISSION)
@Controller('admin/settings')
@error(HttpStatus.UNAUTHORIZED, 'UNAUTHENTICATED.')
@error(
  HttpStatus.FORBIDDEN,
  'INSUFFICIENT_PERMISSION — needs settings.manage (Super Admin).',
)
export class AdminSettingsController {
  constructor(private readonly settings: SiteSettingsService) {}

  @Get()
  @ApiOperation({
    summary: 'Every known setting with its current value and rules',
  })
  @ApiOkResponse({ type: AdminSettingListDto })
  list(): Promise<AdminSettingListDto> {
    return this.settings.listForAdmin();
  }

  @Patch()
  @ApiOperation({
    summary: 'Change one or more settings',
    description:
      'All values are validated first; then the changed keys are saved together, each with an ' +
      'audit row. null or blank clears an optional setting.',
  })
  @ApiOkResponse({
    type: AdminSettingListDto,
    description: 'Every setting as it now is.',
  })
  @error(
    HttpStatus.BAD_REQUEST,
    'VALIDATION_ERROR — details name each invalid or unknown key as values.<key>.',
  )
  update(
    @CurrentPrincipal() principal: Principal,
    @Body() dto: UpdateSettingsDto,
  ): Promise<AdminSettingListDto> {
    return this.settings.update(principal, dto.values);
  }
}
