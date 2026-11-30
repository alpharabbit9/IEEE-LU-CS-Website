import { Body, Controller, Get, Post } from '@nestjs/common';
import { IsInt, IsString, Min } from 'class-validator';
import { Public } from '../../src/auth/decorators/public.decorator.js';
import { getRequestId } from '../../src/common/logging/request-context.js';

export class ProbeDto {
  @IsString()
  name!: string;

  @IsInt()
  @Min(1)
  count!: number;
}

/**
 * Test-only routes for the error, validation and logging pipeline. Public, so these suites stay
 * about the pipeline; authorization has its own guarded test routes.
 */
@Public()
@Controller('probe')
export class ProbeController {
  @Get('ping')
  ping(): { ok: true } {
    return { ok: true };
  }

  @Post()
  create(@Body() dto: ProbeDto): ProbeDto {
    return dto;
  }

  @Post('request-id')
  requestId(): { requestId: string | undefined } {
    return { requestId: getRequestId() };
  }

  @Get('boom')
  boom(): never {
    throw new Error('internal detail that must not leak');
  }
}
