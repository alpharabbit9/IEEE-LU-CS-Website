import { Controller, Get, HttpStatus } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { ErrorResponseDto } from '../common/errors/error-response.dto.js';
import { CurrentPrincipal } from './decorators/current-principal.decorator.js';
import { SessionDto } from './dto/session.dto.js';
import type { Principal } from './principal.js';

/** Self-service lives under `/api/v1/me/*` (RD-12, ADR 0005 §3). */
@ApiTags('session')
@ApiBearerAuth()
@Controller('me/session')
export class MeSessionController {
  @Get()
  @ApiOkResponse({
    type: SessionDto,
    description:
      'Who the caller is, and the roles, permissions and admin scopes resolved from the database.',
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    type: ErrorResponseDto,
    description:
      'UNAUTHENTICATED — missing, invalid or expired token, or no active member behind it.',
  })
  session(@CurrentPrincipal() principal: Principal): SessionDto {
    return SessionDto.fromPrincipal(principal);
  }
}
