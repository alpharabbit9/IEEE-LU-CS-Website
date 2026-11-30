import { Controller, Get, Header, Query, Req, Res } from '@nestjs/common';
import {
  ApiOkResponse,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import type { Request, Response } from 'express';
import {
  IdentifyIfSignedIn,
  Public,
} from '../auth/decorators/public.decorator.js';
import { ErrorResponseDto } from '../common/errors/error-response.dto.js';
import { PublicSiteSettingsDto } from './dto/public-site-settings.dto.js';
import {
  NavigationLocationQueryDto,
  PublicNavigationDto,
} from './navigation/dto/public-navigation.dto.js';
import { NavigationQueryService } from './navigation/navigation-query.service.js';
import { SiteSettingsService } from './site-settings.service.js';

/** Short shared caching; the frontend revalidates on the same cadence (ADR 0010 §6). */
const PUBLIC_CACHE = 'public, max-age=60, stale-while-revalidate=300';

/** Public reads used by every page's header and footer (FOOT-01). */
@ApiTags('settings')
@Public()
@Controller()
export class PublicSettingsController {
  constructor(
    private readonly settings: SiteSettingsService,
    private readonly navigation: NavigationQueryService,
  ) {}

  @Get('settings/public')
  @Header('Cache-Control', PUBLIC_CACHE)
  @ApiOperation({
    summary: 'Public chapter details',
    description:
      'Every public setting key, null when unset. Non-public keys are never returned.',
  })
  @ApiOkResponse({ type: PublicSiteSettingsDto })
  getSettings(): Promise<PublicSiteSettingsDto> {
    return this.settings.getPublic();
  }

  @Get('navigation')
  @IdentifyIfSignedIn()
  @ApiOperation({
    summary: 'Header or footer navigation tree',
    description:
      'Visible items only, at most two levels. Items that need a permission appear only when the ' +
      'request carries a valid bearer token of someone holding it (ADM-04); an invalid token is ' +
      'treated as anonymous.',
  })
  @ApiOkResponse({ type: PublicNavigationDto })
  @ApiResponse({
    status: 400,
    type: ErrorResponseDto,
    description: 'VALIDATION_ERROR — location must be HEADER or FOOTER.',
  })
  getNavigation(
    @Query() { location }: NavigationLocationQueryDto,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<PublicNavigationDto> {
    const { principal } = request;
    // A signed-in answer may include permission-gated items: never share it from a cache.
    response.setHeader(
      'Cache-Control',
      principal ? 'private, no-store' : PUBLIC_CACHE,
    );
    response.setHeader('Vary', 'Authorization');
    return this.navigation.publicTree(location, principal);
  }
}
