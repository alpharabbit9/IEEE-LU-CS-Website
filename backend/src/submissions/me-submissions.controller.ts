import {
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { CurrentPrincipal } from '../auth/decorators/current-principal.decorator.js';
import type { Principal } from '../auth/principal.js';
import { ErrorResponseDto } from '../common/errors/error-response.dto.js';
import { MySubmissionDto } from './dto/submission.dto.js';
import { MySubmissionsService } from './my-submissions.service.js';

@ApiTags('me')
@ApiBearerAuth()
@Controller('me/submissions')
export class MeSubmissionsController {
  constructor(private readonly submissions: MySubmissionsService) {}

  @Get()
  @ApiOperation({ summary: 'Everything I submitted or drafted (SUB-03)' })
  @ApiOkResponse({ type: [MySubmissionDto] })
  list(@CurrentPrincipal() principal: Principal): Promise<MySubmissionDto[]> {
    return this.submissions.list(principal);
  }

  @Post(':id/submit')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Send my draft, or what came back, for review' })
  @ApiNoContentResponse()
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    type: ErrorResponseDto,
    description: 'NOT_FOUND, also when it belongs to someone else.',
  })
  @ApiResponse({
    status: HttpStatus.UNPROCESSABLE_ENTITY,
    type: ErrorResponseDto,
    description: 'SUBMISSION_TRANSITION_INVALID.',
  })
  submit(
    @CurrentPrincipal() principal: Principal,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<void> {
    return this.submissions.submit(principal, id);
  }
}
