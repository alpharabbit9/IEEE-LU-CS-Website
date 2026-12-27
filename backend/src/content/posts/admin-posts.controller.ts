import {
  Body,
  Controller,
  Get,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Put,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { RequirePermission } from '../../access-control/decorators/require-permission.decorator.js';
import { SUBMISSION_REVIEW_PERMISSION } from '../../access-control/permission-codes.js';
import { CurrentPrincipal } from '../../auth/decorators/current-principal.decorator.js';
import type { Principal } from '../../auth/principal.js';
import { ErrorResponseDto } from '../../common/errors/error-response.dto.js';
import { AdminPostsService } from './admin-posts.service.js';
import { PostInputDto } from './dto/post-input.dto.js';
import { PostRecordDto } from './dto/post.dto.js';

@ApiTags('admin: posts')
@ApiBearerAuth()
@ApiResponse({
  status: HttpStatus.FORBIDDEN,
  type: ErrorResponseDto,
  description: 'INSUFFICIENT_PERMISSION or RESOURCE_OUTSIDE_ADMIN_SCOPE.',
})
@Controller('admin/posts')
export class AdminPostsController {
  constructor(private readonly posts: AdminPostsService) {}

  @Get(':id')
  @RequirePermission(SUBMISSION_REVIEW_PERMISSION)
  @ApiOperation({ summary: 'A post as its reviewer sees it' })
  @ApiOkResponse({ type: PostRecordDto })
  get(
    @CurrentPrincipal() principal: Principal,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<PostRecordDto> {
    return this.posts.get(principal, id);
  }

  @Put(':id')
  @RequirePermission(SUBMISSION_REVIEW_PERMISSION)
  @ApiOperation({ summary: 'Edit before or after publishing; logged (SUB-05)' })
  @ApiOkResponse({ type: PostRecordDto })
  @ApiResponse({
    status: HttpStatus.UNPROCESSABLE_ENTITY,
    type: ErrorResponseDto,
    description: 'SUBMISSION_LOCKED: it is with its author, or closed.',
  })
  update(
    @CurrentPrincipal() principal: Principal,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: PostInputDto,
  ): Promise<PostRecordDto> {
    return this.posts.update(principal, id, dto);
  }
}
