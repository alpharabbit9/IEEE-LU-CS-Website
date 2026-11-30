import { Body, Controller, HttpStatus, Post } from '@nestjs/common';
import {
  ApiCreatedResponse,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { ErrorResponseDto } from '../common/errors/error-response.dto.js';
import { AccountsService } from './accounts.service.js';
import { Public } from './decorators/public.decorator.js';
import { AccountCreatedDto } from './dto/account-created.dto.js';
import { CreateAccountDto } from './dto/create-account.dto.js';

/**
 * Sign-ups arrive from the Next.js server, so the limiter sees the server's address, not each
 * visitor's (ADR 0006, Consequences). The limit is therefore shared by everyone signing up at once:
 * high enough for a room of members, far too low to guess IEEE ID and name pairs.
 */
const ACCOUNT_CREATION_LIMIT = { limit: 10, ttl: 60_000 };

@ApiTags('accounts')
@Controller('accounts')
export class AccountsController {
  constructor(private readonly accounts: AccountsService) {}

  @Public()
  @Post()
  @Throttle({ default: ACCOUNT_CREATION_LIMIT })
  @ApiOperation({
    summary: 'Create an account for a member on the club roster',
    description:
      'Accepted only when the IEEE ID and full name match a roster member who has no account yet. ' +
      'Creates the Supabase user, links it to the member and assigns the MEMBER role.',
  })
  @ApiCreatedResponse({ type: AccountCreatedDto })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    type: ErrorResponseDto,
    description: 'VALIDATION_ERROR — a field is missing, malformed or unknown.',
  })
  @ApiResponse({
    status: HttpStatus.CONFLICT,
    type: ErrorResponseDto,
    description:
      'ACCOUNT_ALREADY_EXISTS, EMAIL_ALREADY_REGISTERED or STUDENT_ID_ALREADY_REGISTERED.',
  })
  @ApiResponse({
    status: HttpStatus.UNPROCESSABLE_ENTITY,
    type: ErrorResponseDto,
    description:
      'INVALID_IEEE_ID — no roster member has this IEEE ID and name; WEAK_PASSWORD.',
  })
  @ApiResponse({
    status: HttpStatus.TOO_MANY_REQUESTS,
    type: ErrorResponseDto,
    description: 'RATE_LIMITED.',
  })
  @ApiResponse({
    status: HttpStatus.SERVICE_UNAVAILABLE,
    type: ErrorResponseDto,
    description:
      'AUTH_PROVIDER_UNAVAILABLE — Supabase Auth could not be reached.',
  })
  create(@Body() dto: CreateAccountDto): Promise<AccountCreatedDto> {
    return this.accounts.createAccount(dto);
  }
}
