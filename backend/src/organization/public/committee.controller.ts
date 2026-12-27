import { Controller, Get, Header, Param } from '@nestjs/common';
import {
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { Public } from '../../auth/decorators/public.decorator.js';
import { ErrorResponseDto } from '../../common/errors/error-response.dto.js';
import { CommitteeDto } from './committee.dto.js';
import { CommitteeService } from './committee.service.js';

@ApiTags('team')
@Public()
@Controller('team')
export class CommitteeController {
  constructor(private readonly committees: CommitteeService) {}

  @Get()
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'The committee in office' })
  @ApiOkResponse({ type: CommitteeDto })
  current(): Promise<CommitteeDto> {
    return this.committees.current();
  }

  @Get(':session')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'The committee of a session, e.g. 2025-2026' })
  @ApiOkResponse({ type: CommitteeDto })
  @ApiNotFoundResponse({ type: ErrorResponseDto, description: 'NOT_FOUND.' })
  ofSession(@Param('session') session: string): Promise<CommitteeDto> {
    return this.committees.ofSession(session);
  }
}
