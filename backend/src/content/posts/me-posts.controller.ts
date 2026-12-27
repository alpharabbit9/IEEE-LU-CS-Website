import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  UploadedFile,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { CurrentPrincipal } from '../../auth/decorators/current-principal.decorator.js';
import type { Principal } from '../../auth/principal.js';
import { ErrorResponseDto } from '../../common/errors/error-response.dto.js';
import {
  ImageUpload,
  type UploadedBytes,
} from '../../storage/image-upload.decorator.js';
import { PostInputDto } from './dto/post-input.dto.js';
import { MyPostDto, PostImageDto } from './dto/post.dto.js';
import { MAX_POST_IMAGE_BYTES, MyPostsService } from './my-posts.service.js';

@ApiTags('me')
@ApiBearerAuth()
@ApiResponse({
  status: HttpStatus.NOT_FOUND,
  type: ErrorResponseDto,
  description: 'NOT_FOUND, also when it belongs to someone else.',
})
@ApiResponse({
  status: HttpStatus.UNPROCESSABLE_ENTITY,
  type: ErrorResponseDto,
  description: 'SUBMISSION_LOCKED: it is with the reviewers or decided.',
})
@Controller('me/posts')
export class MePostsController {
  constructor(private readonly posts: MyPostsService) {}

  @Post()
  @ApiOperation({ summary: 'Start a draft (POST-01)' })
  @ApiCreatedResponse({ type: MyPostDto })
  create(
    @CurrentPrincipal() principal: Principal,
    @Body() dto: PostInputDto,
  ): Promise<MyPostDto> {
    return this.posts.create(principal, dto);
  }

  @Post('images')
  @ApiOperation({ summary: 'Store a picture for the text of a post (POST-02)' })
  @ApiOkResponse({ type: PostImageDto })
  @ImageUpload(MAX_POST_IMAGE_BYTES)
  async uploadImage(
    @UploadedFile() file: UploadedBytes | undefined,
  ): Promise<PostImageDto> {
    return { url: await this.posts.uploadImage(bytesOf(file)) };
  }

  @Get(':id')
  @ApiOperation({ summary: 'One of mine' })
  @ApiOkResponse({ type: MyPostDto })
  get(
    @CurrentPrincipal() principal: Principal,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<MyPostDto> {
    return this.posts.get(principal, id);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Change my draft, or one that came back' })
  @ApiOkResponse({ type: MyPostDto })
  update(
    @CurrentPrincipal() principal: Principal,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: PostInputDto,
  ): Promise<MyPostDto> {
    return this.posts.update(principal, id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Discard a draft that was never submitted' })
  @ApiNoContentResponse()
  discard(
    @CurrentPrincipal() principal: Principal,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<void> {
    return this.posts.discard(principal, id);
  }

  @Post(':id/cover')
  @ApiOperation({ summary: 'Set the cover picture (POST-03)' })
  @ApiOkResponse({ type: MyPostDto })
  @ImageUpload(MAX_POST_IMAGE_BYTES)
  setCover(
    @CurrentPrincipal() principal: Principal,
    @Param('id', ParseUUIDPipe) id: string,
    @UploadedFile() file: UploadedBytes | undefined,
  ): Promise<MyPostDto> {
    return this.posts.setCover(principal, id, bytesOf(file));
  }

  @Delete(':id/cover')
  @ApiOperation({ summary: 'Remove the cover picture' })
  @ApiOkResponse({ type: MyPostDto })
  removeCover(
    @CurrentPrincipal() principal: Principal,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<MyPostDto> {
    return this.posts.setCover(principal, id, null);
  }
}

function bytesOf(file: UploadedBytes | undefined): Buffer {
  if (!file) throw new BadRequestException('Choose a file to upload.');
  return file.buffer;
}
