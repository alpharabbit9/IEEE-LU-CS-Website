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
  PdfUpload,
  type UploadedBytes,
} from '../../storage/image-upload.decorator.js';
import { PublicationInputDto } from './dto/publication-input.dto.js';
import { MyPublicationDto } from './dto/publication.dto.js';
import {
  MAX_PDF_BYTES,
  MyPublicationsService,
} from './my-publications.service.js';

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
@Controller('me/publications')
export class MePublicationsController {
  constructor(private readonly publications: MyPublicationsService) {}

  @Post()
  @ApiOperation({ summary: 'Start a draft (PUB-01)' })
  @ApiCreatedResponse({ type: MyPublicationDto })
  create(
    @CurrentPrincipal() principal: Principal,
    @Body() dto: PublicationInputDto,
  ): Promise<MyPublicationDto> {
    return this.publications.create(principal, dto);
  }

  @Get(':id')
  @ApiOperation({ summary: 'One of mine' })
  @ApiOkResponse({ type: MyPublicationDto })
  get(
    @CurrentPrincipal() principal: Principal,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<MyPublicationDto> {
    return this.publications.get(principal, id);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Change my draft, or one that came back' })
  @ApiOkResponse({ type: MyPublicationDto })
  update(
    @CurrentPrincipal() principal: Principal,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: PublicationInputDto,
  ): Promise<MyPublicationDto> {
    return this.publications.update(principal, id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Discard a draft that was never submitted' })
  @ApiNoContentResponse()
  discard(
    @CurrentPrincipal() principal: Principal,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<void> {
    return this.publications.discard(principal, id);
  }

  @Post(':id/pdf')
  @ApiOperation({
    summary:
      'Attach the PDF; it stays private until an admin allows it (PUB-04)',
  })
  @ApiOkResponse({ type: MyPublicationDto })
  @PdfUpload(MAX_PDF_BYTES)
  setPdf(
    @CurrentPrincipal() principal: Principal,
    @Param('id', ParseUUIDPipe) id: string,
    @UploadedFile() file: UploadedBytes | undefined,
  ): Promise<MyPublicationDto> {
    return this.publications.setPdf(principal, id, bytesOf(file));
  }

  @Delete(':id/pdf')
  @ApiOperation({ summary: 'Take the PDF away' })
  @ApiOkResponse({ type: MyPublicationDto })
  removePdf(
    @CurrentPrincipal() principal: Principal,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<MyPublicationDto> {
    return this.publications.setPdf(principal, id, null);
  }
}

function bytesOf(file: UploadedBytes | undefined): Buffer {
  if (!file) throw new BadRequestException('Choose a file to upload.');
  return file.buffer;
}
