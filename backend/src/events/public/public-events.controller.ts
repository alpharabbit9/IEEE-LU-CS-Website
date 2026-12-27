import { Controller, Get, Header, Param, Query } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { Public } from '../../auth/decorators/public.decorator.js';
import { ErrorResponseDto } from '../../common/errors/error-response.dto.js';
import { PUBLIC_CACHE } from '../../common/http/public-cache.js';
import { PublicEventsQueryDto } from '../dto/event-query.dto.js';
import {
  EventFiltersDto,
  PublicEventDto,
  PublicEventListDto,
} from '../dto/event.dto.js';
import { PublicEventsService } from './public-events.service.js';

@ApiTags('events')
@Public()
@Controller('events')
export class PublicEventsController {
  constructor(private readonly events: PublicEventsService) {}

  @Get()
  @Header('Cache-Control', PUBLIC_CACHE)
  @ApiOperation({
    summary: 'Published events',
    description:
      'Upcoming events come soonest first, every other list latest first. Pass `nextCursor` as `cursor` with the same filters for the next page.',
  })
  @ApiOkResponse({ type: PublicEventListDto })
  @ApiBadRequestResponse({ type: ErrorResponseDto })
  list(@Query() query: PublicEventsQueryDto): Promise<PublicEventListDto> {
    return this.events.list(query);
  }

  // Event slugs end with a year, so none can be called "filters".
  @Get('filters')
  @Header('Cache-Control', PUBLIC_CACHE)
  @ApiOperation({ summary: 'Years and categories to filter by' })
  @ApiOkResponse({ type: EventFiltersDto })
  filters(): Promise<EventFiltersDto> {
    return this.events.filters();
  }

  @Get(':slug')
  @Header('Cache-Control', PUBLIC_CACHE)
  @ApiOperation({ summary: 'One published event' })
  @ApiOkResponse({ type: PublicEventDto })
  @ApiNotFoundResponse({
    type: ErrorResponseDto,
    description: 'NOT_FOUND, also for drafts and archived events.',
  })
  detail(@Param('slug') slug: string): Promise<PublicEventDto> {
    return this.events.detail(slug);
  }
}
