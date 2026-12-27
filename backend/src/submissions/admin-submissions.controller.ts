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
import { SUBMISSION_REVIEW_PERMISSION } from '../access-control/permission-codes.js';
import { CurrentPrincipal } from '../auth/decorators/current-principal.decorator.js';
import type { Principal } from '../auth/principal.js';
import { ErrorResponseDto } from '../common/errors/error-response.dto.js';
import {
  FeedbackDto,
  SubmissionDetailDto,
  SubmissionListDto,
  SubmissionsQueryDto,
} from './dto/submission.dto.js';
import { ReviewQueueService } from './review-queue.service.js';

@ApiTags('admin: submissions')
@ApiBearerAuth()
@RequirePermission(SUBMISSION_REVIEW_PERMISSION)
@ApiResponse({
  status: HttpStatus.FORBIDDEN,
  type: ErrorResponseDto,
  description: 'INSUFFICIENT_PERMISSION or RESOURCE_OUTSIDE_ADMIN_SCOPE.',
})
@ApiResponse({
  status: HttpStatus.UNPROCESSABLE_ENTITY,
  type: ErrorResponseDto,
  description: 'SUBMISSION_TRANSITION_INVALID.',
})
@Controller('admin/submissions')
export class AdminSubmissionsController {
  constructor(private readonly queue: ReviewQueueService) {}

  @Get()
  @ApiOperation({
    summary: 'The review queue, for every content type (SUB-07)',
  })
  @ApiOkResponse({ type: SubmissionListDto })
  list(
    @CurrentPrincipal() principal: Principal,
    @Query() query: SubmissionsQueryDto,
  ): Promise<SubmissionListDto> {
    return this.queue.list(principal, query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'One submission with its history' })
  @ApiOkResponse({ type: SubmissionDetailDto })
  detail(
    @CurrentPrincipal() principal: Principal,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<SubmissionDetailDto> {
    return this.queue.detail(principal, id);
  }

  @Post(':id/start-review')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Take it into review' })
  @ApiOkResponse({ type: SubmissionDetailDto })
  start(
    @CurrentPrincipal() principal: Principal,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<SubmissionDetailDto> {
    return this.queue.decide(principal, id, 'UNDER_REVIEW');
  }

  @Post(':id/approve')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Approve and publish, or bring back from the archive',
    description: 'Also needs the publish permission of the content type.',
  })
  @ApiOkResponse({ type: SubmissionDetailDto })
  approve(
    @CurrentPrincipal() principal: Principal,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<SubmissionDetailDto> {
    return this.queue.decide(principal, id, 'APPROVED');
  }

  @Post(':id/return')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Send back to the author with a note (SUB-02)' })
  @ApiOkResponse({ type: SubmissionDetailDto })
  sendBack(
    @CurrentPrincipal() principal: Principal,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() { feedback }: FeedbackDto,
  ): Promise<SubmissionDetailDto> {
    return this.queue.decide(principal, id, 'RETURNED', feedback);
  }

  @Post(':id/reject')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Reject with a note (SUB-02)' })
  @ApiOkResponse({ type: SubmissionDetailDto })
  reject(
    @CurrentPrincipal() principal: Principal,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() { feedback }: FeedbackDto,
  ): Promise<SubmissionDetailDto> {
    return this.queue.decide(principal, id, 'REJECTED', feedback);
  }

  @Post(':id/archive')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Take something published off the website' })
  @ApiOkResponse({ type: SubmissionDetailDto })
  archive(
    @CurrentPrincipal() principal: Principal,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<SubmissionDetailDto> {
    return this.queue.decide(principal, id, 'ARCHIVED');
  }
}
