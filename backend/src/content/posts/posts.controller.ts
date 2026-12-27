import { Controller, Get, Header, Param, Query } from '@nestjs/common';
import {
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { Public } from '../../auth/decorators/public.decorator.js';
import { ErrorResponseDto } from '../../common/errors/error-response.dto.js';
import { PostsQueryDto } from './dto/post-input.dto.js';
import {
  PostFiltersDto,
  PostTypeDto,
  PublicPostDto,
  PublicPostListDto,
} from './dto/post.dto.js';
import { PublicPostsService } from './public-posts.service.js';

/** Never cached: an author who closes their profile must see link and photo gone at once (PRIV-05). */
@ApiTags('posts')
@Public()
@Controller()
export class PostsController {
  constructor(private readonly posts: PublicPostsService) {}

  @Get('posts')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Published posts, latest first (POST-01)' })
  @ApiOkResponse({ type: PublicPostListDto })
  list(@Query() query: PostsQueryDto): Promise<PublicPostListDto> {
    return this.posts.list(query);
  }

  @Get('posts/filters')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'What the list can be filtered by' })
  @ApiOkResponse({ type: PostFiltersDto })
  filters(): Promise<PostFiltersDto> {
    return this.posts.filters();
  }

  @Get('posts/types')
  @ApiOperation({ summary: 'Types a new post can have (POST-01)' })
  @ApiOkResponse({ type: [PostTypeDto] })
  types(): Promise<PostTypeDto[]> {
    return this.posts.types();
  }

  @Get('posts/:slug')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'One post with its author and related posts' })
  @ApiOkResponse({ type: PublicPostDto })
  @ApiNotFoundResponse({
    type: ErrorResponseDto,
    description: 'NOT_FOUND, also while it is not published.',
  })
  detail(@Param('slug') slug: string): Promise<PublicPostDto> {
    return this.posts.detail(slug);
  }

  @Get('members/:slug/posts')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Published posts of one member (MEM-13)' })
  @ApiOkResponse({ type: PublicPostListDto })
  ofMember(
    @Param('slug') slug: string,
    @Query() query: PostsQueryDto,
  ): Promise<PublicPostListDto> {
    return this.posts.list({ ...query, author: slug });
  }
}
