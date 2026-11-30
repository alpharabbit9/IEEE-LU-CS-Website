import { Controller, Get, HttpStatus } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { ErrorResponseDto } from '../common/errors/error-response.dto.js';
import { AdminScopeService } from './admin-scope.service.js';
import { RequirePermission } from './decorators/require-permission.decorator.js';
import { ContentDomainDto } from './dto/content-domain.dto.js';
import { ADMIN_MANAGE_PERMISSION } from './permission-codes.js';

/** The section picker of the admin-accounts page (plan.md Phase 06). */
@ApiTags('admin: accounts')
@ApiBearerAuth()
@Controller('admin/content-domains')
export class ContentDomainsController {
  constructor(private readonly scopes: AdminScopeService) {}

  @Get()
  @RequirePermission(ADMIN_MANAGE_PERMISSION)
  @ApiOperation({ summary: 'List the sections a Department Admin can manage' })
  @ApiOkResponse({ type: [ContentDomainDto] })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    type: ErrorResponseDto,
    description: 'UNAUTHENTICATED.',
  })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    type: ErrorResponseDto,
    description: 'INSUFFICIENT_PERMISSION — needs admin.manage.',
  })
  list(): Promise<ContentDomainDto[]> {
    return this.scopes.listDomains();
  }
}
