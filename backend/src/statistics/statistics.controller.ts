import { Body, Controller, Get, Header, HttpStatus, Put } from '@nestjs/common';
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
import { Public } from '../auth/decorators/public.decorator.js';
import type { Principal } from '../auth/principal.js';
import { ErrorResponseDto } from '../common/errors/error-response.dto.js';
import { PUBLIC_CACHE } from '../common/http/public-cache.js';
import {
  AdminStatisticsDto,
  PublicStatisticsDto,
  UpdateStatisticsDto,
} from './statistics.dto.js';
import { StatisticsService } from './statistics.service.js';

const error = (status: HttpStatus, description: string) =>
  ApiResponse({ status, type: ErrorResponseDto, description });

@ApiTags('statistics')
@Public()
@Controller('statistics')
export class PublicStatisticsController {
  constructor(private readonly statistics: StatisticsService) {}

  @Get('public')
  @Header('Cache-Control', PUBLIC_CACHE)
  @ApiOperation({
    summary: 'Impact numbers of the chapter (HOME-04, ABT-04)',
    description:
      'Counted from the records: active members, and what is published.',
  })
  @ApiOkResponse({ type: PublicStatisticsDto })
  get(): Promise<PublicStatisticsDto> {
    return this.statistics.getPublic();
  }
}

/** Website settings are Super Admin only (prd.md §3.4, ADM-07). */
@ApiTags('admin: settings')
@ApiBearerAuth()
@RequirePermission(SETTINGS_MANAGE_PERMISSION)
@Controller('admin/settings/statistics')
@error(HttpStatus.UNAUTHORIZED, 'UNAUTHENTICATED.')
@error(
  HttpStatus.FORBIDDEN,
  'INSUFFICIENT_PERMISSION — needs settings.manage (Super Admin).',
)
export class AdminStatisticsController {
  constructor(private readonly statistics: StatisticsService) {}

  @Get()
  @ApiOperation({ summary: 'Which numbers are shown, and their values now' })
  @ApiOkResponse({ type: AdminStatisticsDto })
  get(): Promise<AdminStatisticsDto> {
    return this.statistics.getForAdmin();
  }

  @Put()
  @ApiOperation({ summary: 'Choose numbers, labels and order. Audited.' })
  @ApiOkResponse({ type: AdminStatisticsDto })
  @error(HttpStatus.BAD_REQUEST, 'VALIDATION_ERROR.')
  update(
    @CurrentPrincipal() principal: Principal,
    @Body() dto: UpdateStatisticsDto,
  ): Promise<AdminStatisticsDto> {
    return this.statistics.update(principal, dto);
  }
}
