import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  StreamableFile,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiProduces,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { RequirePermission } from '../access-control/decorators/require-permission.decorator.js';
import {
  CERTIFICATE_ISSUE_PERMISSION,
  CERTIFICATE_REVOKE_PERMISSION,
} from '../access-control/permission-codes.js';
import { CurrentPrincipal } from '../auth/decorators/current-principal.decorator.js';
import type { Principal } from '../auth/principal.js';
import { ErrorResponseDto } from '../common/errors/error-response.dto.js';
import { AdminCertificatesService } from './admin-certificates.service.js';
import {
  BulkIssueDto,
  BulkIssueResultDto,
  CertifiableAchievementDto,
  CertifiableEventDto,
  CertifiablePeopleDto,
  CertificateDetailDto,
  CertificateListDto,
  CertificatesQueryDto,
  IssueCertificateDto,
  RevokeCertificateDto,
} from './dto/admin-certificate.dto.js';
import { IssueCertificatesService } from './issue-certificates.service.js';
import { pdfDownload } from './pdf-download.js';
import { CertificatePdfService } from './render/certificate-pdf.service.js';

const searchText = (value: unknown) =>
  typeof value === 'string' ? value.trim().slice(0, 100) : '';

@ApiTags('admin: certificates')
@ApiBearerAuth()
@RequirePermission(CERTIFICATE_ISSUE_PERMISSION)
@ApiResponse({
  status: HttpStatus.FORBIDDEN,
  type: ErrorResponseDto,
  description: 'INSUFFICIENT_PERMISSION: Executive Admin and above.',
})
@Controller('admin/certificates')
export class AdminCertificatesController {
  constructor(
    private readonly certificates: AdminCertificatesService,
    private readonly issuing: IssueCertificatesService,
    private readonly pdf: CertificatePdfService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'All certificates, latest first' })
  @ApiOkResponse({ type: CertificateListDto })
  list(@Query() query: CertificatesQueryDto): Promise<CertificateListDto> {
    return this.certificates.list(query);
  }

  @Get('events')
  @ApiOperation({ summary: 'Events with members on record, latest first' })
  @ApiQuery({ name: 'search', required: false })
  @ApiOkResponse({ type: [CertifiableEventDto] })
  events(@Query('search') search?: string): Promise<CertifiableEventDto[]> {
    return this.certificates.events(searchText(search));
  }

  @Get('events/:eventId/people')
  @ApiOperation({ summary: 'Who took part and who already has a certificate' })
  @ApiOkResponse({ type: CertifiablePeopleDto })
  people(
    @Param('eventId', ParseUUIDPipe) eventId: string,
  ): Promise<CertifiablePeopleDto> {
    return this.certificates.people(eventId);
  }

  @Get('achievements')
  @ApiOperation({ summary: 'Find a published achievement by title or member' })
  @ApiQuery({ name: 'search', required: false })
  @ApiOkResponse({ type: [CertifiableAchievementDto] })
  achievements(
    @Query('search') search?: string,
  ): Promise<CertifiableAchievementDto[]> {
    return this.certificates.achievementOptions(searchText(search));
  }

  @Post()
  @ApiOperation({ summary: 'Issue one (CER-01)' })
  @ApiCreatedResponse({ type: CertificateDetailDto })
  @ApiResponse({
    status: HttpStatus.CONFLICT,
    type: ErrorResponseDto,
    description: 'CERTIFICATE_ALREADY_ISSUED.',
  })
  async issue(
    @CurrentPrincipal() principal: Principal,
    @Body() dto: IssueCertificateDto,
  ): Promise<CertificateDetailDto> {
    return this.certificates.detail(await this.issuing.issue(principal, dto));
  }

  @Post('bulk')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Issue to many people of one event (CER-09)' })
  @ApiOkResponse({ type: BulkIssueResultDto })
  issueMany(
    @CurrentPrincipal() principal: Principal,
    @Body() dto: BulkIssueDto,
  ): Promise<BulkIssueResultDto> {
    return this.issuing.issueMany(principal, dto);
  }

  @Get(':id')
  @ApiOperation({ summary: 'One certificate with its address and QR code' })
  @ApiOkResponse({ type: CertificateDetailDto })
  detail(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<CertificateDetailDto> {
    return this.certificates.detail(id);
  }

  @Get(':id/pdf')
  @ApiOperation({ summary: 'The document' })
  @ApiProduces('application/pdf')
  async download(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<StreamableFile> {
    return pdfDownload(await this.pdf.render(await this.certificates.row(id)));
  }

  @Post(':id/revoke')
  @HttpCode(HttpStatus.OK)
  @RequirePermission(CERTIFICATE_REVOKE_PERMISSION)
  @ApiOperation({ summary: 'Declare it invalid, with a reason (CER-07)' })
  @ApiOkResponse({ type: CertificateDetailDto })
  @ApiResponse({
    status: HttpStatus.UNPROCESSABLE_ENTITY,
    type: ErrorResponseDto,
    description: 'CERTIFICATE_ALREADY_REVOKED.',
  })
  revoke(
    @CurrentPrincipal() principal: Principal,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() { reason }: RevokeCertificateDto,
  ): Promise<CertificateDetailDto> {
    return this.certificates.revoke(principal, id, reason);
  }
}
