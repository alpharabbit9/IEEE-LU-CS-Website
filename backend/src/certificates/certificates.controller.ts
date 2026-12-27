import { Controller, Get, Header, HttpStatus, Param } from '@nestjs/common';
import {
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { Public } from '../auth/decorators/public.decorator.js';
import { ErrorResponseDto } from '../common/errors/error-response.dto.js';
import { VERIFY_THROTTLE } from '../common/throttling/profiles.js';
import { VerificationDto } from './dto/verification.dto.js';
import { VerificationService } from './verification.service.js';

@ApiTags('certificates')
@Public()
@Throttle(VERIFY_THROTTLE)
@Controller('certificates')
export class CertificatesController {
  constructor(private readonly verification: VerificationService) {}

  /** Always 200: a revoked or unknown certificate is an answer, not an error (CER-07). */
  @Get(':code')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Is this certificate genuine? (CER-04, CER-10)' })
  @ApiParam({ name: 'code', description: 'Spaces and dashes are ignored.' })
  @ApiOkResponse({ type: VerificationDto })
  @ApiResponse({
    status: HttpStatus.TOO_MANY_REQUESTS,
    type: ErrorResponseDto,
    description: '30 per minute and visitor.',
  })
  verify(@Param('code') code: string): Promise<VerificationDto> {
    return this.verification.verify(code);
  }
}
