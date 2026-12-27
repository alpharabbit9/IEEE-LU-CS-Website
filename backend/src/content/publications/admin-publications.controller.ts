import {
  Body,
  Controller,
  Get,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Put,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { RequirePermission } from '../../access-control/decorators/require-permission.decorator.js';
import {
  PUBLICATION_PUBLISH_PERMISSION,
  SUBMISSION_REVIEW_PERMISSION,
} from '../../access-control/permission-codes.js';
import { CurrentPrincipal } from '../../auth/decorators/current-principal.decorator.js';
import type { Principal } from '../../auth/principal.js';
import { ErrorResponseDto } from '../../common/errors/error-response.dto.js';
import { AdminPublicationsService } from './admin-publications.service.js';
import {
  PdfConfirmationDto,
  PublicationInputDto,
} from './dto/publication-input.dto.js';
import { PdfLinkDto, PublicationRecordDto } from './dto/publication.dto.js';

@ApiTags('admin: publications')
@ApiBearerAuth()
@ApiResponse({
  status: HttpStatus.FORBIDDEN,
  type: ErrorResponseDto,
  description: 'INSUFFICIENT_PERMISSION or RESOURCE_OUTSIDE_ADMIN_SCOPE.',
})
@Controller('admin/publications')
export class AdminPublicationsController {
  constructor(private readonly publications: AdminPublicationsService) {}

  @Get(':id')
  @RequirePermission(SUBMISSION_REVIEW_PERMISSION)
  @ApiOperation({ summary: 'A publication as its reviewer sees it' })
  @ApiOkResponse({ type: PublicationRecordDto })
  get(
    @CurrentPrincipal() principal: Principal,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<PublicationRecordDto> {
    return this.publications.get(principal, id);
  }

  @Put(':id')
  @RequirePermission(SUBMISSION_REVIEW_PERMISSION)
  @ApiOperation({ summary: 'Edit before or after publishing; logged (SUB-05)' })
  @ApiOkResponse({ type: PublicationRecordDto })
  @ApiResponse({
    status: HttpStatus.UNPROCESSABLE_ENTITY,
    type: ErrorResponseDto,
    description: 'SUBMISSION_LOCKED: it is with its author, or closed.',
  })
  update(
    @CurrentPrincipal() principal: Principal,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: PublicationInputDto,
  ): Promise<PublicationRecordDto> {
    return this.publications.update(principal, id, dto);
  }

  @Get(':id/pdf')
  @RequirePermission(SUBMISSION_REVIEW_PERMISSION)
  @ApiOperation({ summary: 'A short-lived link to the attached PDF' })
  @ApiOkResponse({ type: PdfLinkDto })
  pdf(
    @CurrentPrincipal() principal: Principal,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<PdfLinkDto> {
    return this.publications.pdfLink(principal, id);
  }

  @Put(':id/pdf-confirmation')
  @RequirePermission(PUBLICATION_PUBLISH_PERMISSION)
  @ApiOperation({
    summary: 'Say whether the chapter may share the PDF; logged (PUB-04)',
  })
  @ApiOkResponse({ type: PublicationRecordDto })
  confirmPdf(
    @CurrentPrincipal() principal: Principal,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() { confirmed }: PdfConfirmationDto,
  ): Promise<PublicationRecordDto> {
    return this.publications.confirmPdf(principal, id, confirmed);
  }
}
