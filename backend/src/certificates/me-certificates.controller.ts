import {
  Controller,
  Get,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  StreamableFile,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiProduces,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { CurrentPrincipal } from '../auth/decorators/current-principal.decorator.js';
import type { Principal } from '../auth/principal.js';
import { ErrorResponseDto } from '../common/errors/error-response.dto.js';
import { MyCertificateDto } from './dto/member-certificate.dto.js';
import { MemberCertificatesService } from './member-certificates.service.js';
import { pdfDownload } from './pdf-download.js';
import { CertificatePdfService } from './render/certificate-pdf.service.js';

@ApiTags('me')
@ApiBearerAuth()
@Controller('me/certificates')
export class MeCertificatesController {
  constructor(
    private readonly certificates: MemberCertificatesService,
    private readonly pdf: CertificatePdfService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'My certificates, latest first (CER-08)' })
  @ApiOkResponse({ type: [MyCertificateDto] })
  list(@CurrentPrincipal() principal: Principal): Promise<MyCertificateDto[]> {
    return this.certificates.mine(principal);
  }

  @Get(':id/pdf')
  @ApiOperation({ summary: 'Download one of mine' })
  @ApiProduces('application/pdf')
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    type: ErrorResponseDto,
    description: 'NOT_FOUND, also when it belongs to someone else.',
  })
  @ApiResponse({
    status: HttpStatus.UNPROCESSABLE_ENTITY,
    type: ErrorResponseDto,
    description: 'CERTIFICATE_ALREADY_REVOKED.',
  })
  async download(
    @CurrentPrincipal() principal: Principal,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<StreamableFile> {
    return pdfDownload(
      await this.pdf.render(await this.certificates.ownRow(principal, id)),
    );
  }
}
