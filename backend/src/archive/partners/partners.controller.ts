import { Controller, Get, Header, HttpStatus, Query } from '@nestjs/common';
import {
  ApiOkResponse,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { Public } from '../../auth/decorators/public.decorator.js';
import { ErrorResponseDto } from '../../common/errors/error-response.dto.js';
import { PUBLIC_CACHE } from '../../common/http/public-cache.js';
import { PublicPartnersQueryDto } from './dto/list-partners.query.js';
import { PublicPartnersDto } from './dto/partner.dto.js';
import { PartnersQueryService } from './partners-query.service.js';

@ApiTags('partners')
@Public()
@Controller('partners')
export class PublicPartnersController {
  constructor(private readonly partners: PartnersQueryService) {}

  @Get()
  @Header('Cache-Control', PUBLIC_CACHE)
  @ApiOperation({ summary: 'Sponsors or collaborations (SPO-01, SPO-02)' })
  @ApiOkResponse({ type: PublicPartnersDto })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    type: ErrorResponseDto,
    description: 'VALIDATION_ERROR — unknown or missing group.',
  })
  list(@Query() { group }: PublicPartnersQueryDto): Promise<PublicPartnersDto> {
    return this.partners.listPublic(group);
  }
}
