import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { RequirePermission } from '../access-control/decorators/require-permission.decorator.js';
import {
  APPLICATION_READ_PERMISSION,
  APPLICATION_REVIEW_PERMISSION,
} from '../access-control/permission-codes.js';
import { CurrentPrincipal } from '../auth/decorators/current-principal.decorator.js';
import type { Principal } from '../auth/principal.js';
import { ErrorResponseDto } from '../common/errors/error-response.dto.js';
import { ApplicationReviewService } from './application-review.service.js';
import { ApplicationsService } from './applications.service.js';
import {
  ApplicationDetailDto,
  ApplicationListDto,
  ListApplicationsQueryDto,
  RejectApplicationDto,
} from './dto/admin-application.dto.js';

const error = (status: HttpStatus, description: string) =>
  ApiResponse({ status, type: ErrorResponseDto, description });

const NOT_FOUND = error(
  HttpStatus.NOT_FOUND,
  'NOT_FOUND — no such application.',
);
const WRONG_STATUS = error(
  HttpStatus.UNPROCESSABLE_ENTITY,
  'APPLICATION_TRANSITION_INVALID; on approval also INVITE_NOT_SENT.',
);

/** Reviewing applications (APP-02..05): Executive Admin and above (prd.md §3.4). */
@ApiTags('admin: applications')
@ApiBearerAuth()
@Controller('admin/applications')
@error(HttpStatus.UNAUTHORIZED, 'UNAUTHENTICATED.')
@error(HttpStatus.FORBIDDEN, 'INSUFFICIENT_PERMISSION.')
@error(HttpStatus.BAD_REQUEST, 'VALIDATION_ERROR.')
export class AdminApplicationsController {
  constructor(
    private readonly applications: ApplicationsService,
    private readonly review: ApplicationReviewService,
  ) {}

  @Get()
  @RequirePermission(APPLICATION_READ_PERMISSION)
  @ApiOperation({ summary: 'Applications to join' })
  @ApiOkResponse({ type: ApplicationListDto })
  list(@Query() query: ListApplicationsQueryDto): Promise<ApplicationListDto> {
    return this.applications.list(query);
  }

  @Get(':id')
  @RequirePermission(APPLICATION_READ_PERMISSION)
  @ApiOperation({ summary: 'One application in full' })
  @ApiOkResponse({ type: ApplicationDetailDto })
  @NOT_FOUND
  get(@Param('id', ParseUUIDPipe) id: string): Promise<ApplicationDetailDto> {
    return this.applications.get(id);
  }

  @Post(':id/start-review')
  @HttpCode(HttpStatus.OK)
  @RequirePermission(APPLICATION_REVIEW_PERMISSION)
  @ApiOperation({ summary: 'Submitted → Under review' })
  @ApiOkResponse({ type: ApplicationDetailDto })
  @NOT_FOUND
  @WRONG_STATUS
  async startReview(
    @CurrentPrincipal() principal: Principal,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<ApplicationDetailDto> {
    await this.review.startReview(principal, id);
    return this.applications.get(id);
  }

  @Post(':id/approve')
  @HttpCode(HttpStatus.OK)
  @RequirePermission(APPLICATION_REVIEW_PERMISSION)
  @ApiOperation({
    summary: 'Under review → Approved: creates the member and invites them',
    description:
      'An existing member without an account is linked instead of added twice (ADR 0016 §3).',
  })
  @ApiOkResponse({ type: ApplicationDetailDto })
  @NOT_FOUND
  @WRONG_STATUS
  @error(
    HttpStatus.CONFLICT,
    'EMAIL_ALREADY_REGISTERED, or APPLICANT_MATCH_CONFLICT when the details belong to someone else.',
  )
  @error(HttpStatus.TOO_MANY_REQUESTS, 'RATE_LIMITED — invitation emails.')
  @error(HttpStatus.SERVICE_UNAVAILABLE, 'AUTH_PROVIDER_UNAVAILABLE.')
  async approve(
    @CurrentPrincipal() principal: Principal,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<ApplicationDetailDto> {
    await this.review.approve(principal, id);
    return this.applications.get(id);
  }

  @Post(':id/reject')
  @HttpCode(HttpStatus.OK)
  @RequirePermission(APPLICATION_REVIEW_PERMISSION)
  @ApiOperation({ summary: 'Under review → Rejected, with a note' })
  @ApiOkResponse({ type: ApplicationDetailDto })
  @NOT_FOUND
  @WRONG_STATUS
  async reject(
    @CurrentPrincipal() principal: Principal,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() { note }: RejectApplicationDto,
  ): Promise<ApplicationDetailDto> {
    await this.review.reject(principal, id, note);
    return this.applications.get(id);
  }
}
