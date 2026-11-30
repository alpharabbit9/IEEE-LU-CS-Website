import { Controller, Get, HttpStatus, Res } from '@nestjs/common';
import { ApiOkResponse, ApiResponse, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import { Public } from '../../auth/decorators/public.decorator.js';
import { ErrorResponseDto } from '../errors/error-response.dto.js';
import { HealthResponseDto } from './dto/health-response.dto.js';
import { HealthService } from './health.service.js';

// Uptime monitors and load balancers call this without credentials.
@Public()
@ApiTags('health')
@Controller('health')
export class HealthController {
  constructor(private readonly health: HealthService) {}

  @Get()
  @ApiOkResponse({
    type: HealthResponseDto,
    description: 'The app is running and the database answers.',
  })
  @ApiResponse({
    status: HttpStatus.SERVICE_UNAVAILABLE,
    type: HealthResponseDto,
    description:
      'The app is running but the database does not answer (`db: down`).',
  })
  @ApiResponse({
    status: HttpStatus.TOO_MANY_REQUESTS,
    type: ErrorResponseDto,
    description: 'RATE_LIMITED',
  })
  async check(
    @Res({ passthrough: true }) response: Response,
  ): Promise<HealthResponseDto> {
    const result = await this.health.check();
    // A non-200 status lets uptime monitors and load balancers see a failing dependency.
    if (result.status === 'error')
      response.status(HttpStatus.SERVICE_UNAVAILABLE);
    return result;
  }
}
