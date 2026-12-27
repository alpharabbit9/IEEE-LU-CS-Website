import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import {
  ApiNoContentResponse,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { Public } from '../auth/decorators/public.decorator.js';
import { ErrorResponseDto } from '../common/errors/error-response.dto.js';
import { PUBLIC_WRITE_THROTTLE } from '../common/throttling/profiles.js';
import { ApplicationsService } from './applications.service.js';
import { CreateApplicationDto } from './dto/create-application.dto.js';

const error = (status: HttpStatus, description: string) =>
  ApiResponse({ status, type: ErrorResponseDto, description });

@ApiTags('applications')
@Public()
@Controller('applications')
export class ApplicationsController {
  constructor(private readonly applications: ApplicationsService) {}

  @Post()
  @HttpCode(HttpStatus.NO_CONTENT)
  @Throttle(PUBLIC_WRITE_THROTTLE)
  @ApiOperation({
    summary: 'Apply to join the chapter (APP-01)',
    description:
      'Stored as SUBMITTED; the applicant gets a confirmation email.',
  })
  @ApiNoContentResponse({ description: 'Received.' })
  @error(HttpStatus.BAD_REQUEST, 'VALIDATION_ERROR.')
  @error(HttpStatus.CONFLICT, 'APPLICATION_ALREADY_OPEN.')
  @error(HttpStatus.UNPROCESSABLE_ENTITY, 'SUBMITTED_TOO_FAST.')
  @error(HttpStatus.TOO_MANY_REQUESTS, 'RATE_LIMITED.')
  submit(@Body() dto: CreateApplicationDto): Promise<void> {
    return this.applications.submit(dto);
  }
}
