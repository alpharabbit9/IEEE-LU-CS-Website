import { Controller, Get, Header, Param, Query } from '@nestjs/common';
import {
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { Public } from '../../auth/decorators/public.decorator.js';
import { ErrorResponseDto } from '../../common/errors/error-response.dto.js';
import { PublicationsQueryDto } from './dto/publication-input.dto.js';
import {
  PdfLinkDto,
  PublicationTypeDto,
  PublicationFiltersDto,
  PublicPublicationListDto,
} from './dto/publication.dto.js';
import { PublicPublicationsService } from './public-publications.service.js';

/** Never cached: somebody who closes their profile must see link and photo gone at once (PRIV-05). */
@ApiTags('publications')
@Public()
@Controller()
export class PublicationsController {
  constructor(private readonly publications: PublicPublicationsService) {}

  @Get('publications')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Publications, latest first (PUB-03)' })
  @ApiOkResponse({ type: PublicPublicationListDto })
  list(
    @Query() query: PublicationsQueryDto,
  ): Promise<PublicPublicationListDto> {
    return this.publications.list(query);
  }

  @Get('publications/filters')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'What the list can be filtered by' })
  @ApiOkResponse({ type: PublicationFiltersDto })
  filters(): Promise<PublicationFiltersDto> {
    return this.publications.filters();
  }

  @Get('publications/types')
  @ApiOperation({ summary: 'Types a new publication can have (PUB-01)' })
  @ApiOkResponse({ type: [PublicationTypeDto] })
  types(): Promise<PublicationTypeDto[]> {
    return this.publications.types();
  }

  @Get('publications/:slug/pdf')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'A short-lived link to a PDF that may be shared' })
  @ApiOkResponse({ type: PdfLinkDto })
  @ApiNotFoundResponse({
    type: ErrorResponseDto,
    description: 'NOT_FOUND, also while the PDF may not be shared (PUB-04).',
  })
  pdf(@Param('slug') slug: string): Promise<PdfLinkDto> {
    return this.publications.pdfLink(slug);
  }

  @Get('members/:slug/publications')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Publications one member wrote (MEM-12)' })
  @ApiOkResponse({ type: PublicPublicationListDto })
  ofMember(
    @Param('slug') slug: string,
    @Query() query: PublicationsQueryDto,
  ): Promise<PublicPublicationListDto> {
    return this.publications.list({ ...query, author: slug });
  }
}
