import { Controller, Get, Header, Param, Query } from '@nestjs/common';
import {
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { Public } from '../../auth/decorators/public.decorator.js';
import { ErrorResponseDto } from '../../common/errors/error-response.dto.js';
import { AlbumPageQueryDto, AlbumsQueryDto } from './dto/gallery-input.dto.js';
import { AlbumDto, AlbumListDto } from './dto/gallery.dto.js';
import { PublicGalleryService } from './public-gallery.service.js';

/** Never cached: a photo somebody asked to take down must be gone at once. */
@ApiTags('gallery')
@Public()
@Controller()
export class GalleryController {
  constructor(private readonly gallery: PublicGalleryService) {}

  @Get('gallery')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Albums, latest year first (GAL-01)' })
  @ApiOkResponse({ type: AlbumListDto })
  list(@Query() query: AlbumsQueryDto): Promise<AlbumListDto> {
    return this.gallery.list(query);
  }

  @Get('gallery/years')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Years with an album' })
  @ApiOkResponse({ type: [Number] })
  years(): Promise<number[]> {
    return this.gallery.years();
  }

  @Get('gallery/:slug')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'An album with one page of its photos and videos' })
  @ApiOkResponse({ type: AlbumDto })
  @ApiNotFoundResponse({ type: ErrorResponseDto, description: 'NOT_FOUND.' })
  album(
    @Param('slug') slug: string,
    @Query() query: AlbumPageQueryDto,
  ): Promise<AlbumDto> {
    return this.gallery.album(slug, query);
  }

  @Get('events/:slug/gallery')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'The album of an event (GAL-06)' })
  @ApiOkResponse({ type: AlbumDto })
  @ApiNotFoundResponse({ type: ErrorResponseDto, description: 'NOT_FOUND.' })
  ofEvent(
    @Param('slug') slug: string,
    @Query() query: AlbumPageQueryDto,
  ): Promise<AlbumDto> {
    return this.gallery.ofEvent(slug, query);
  }
}
