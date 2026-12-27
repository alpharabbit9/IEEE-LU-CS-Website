import { Controller, Get, Header } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Public } from '../../auth/decorators/public.decorator.js';
import { HistoryDto } from './dto/history.dto.js';
import { PublicHistoryService } from './public-history.service.js';

/** Never cached: it names achievements, which a member can hide at any time (PRIV-05). */
@ApiTags('history')
@Public()
@Controller('history')
export class HistoryController {
  constructor(private readonly history: PublicHistoryService) {}

  @Get()
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'The timeline of the chapter by year (HIS-01)' })
  @ApiOkResponse({ type: HistoryDto })
  timeline(): Promise<HistoryDto> {
    return this.history.timeline();
  }
}
