import {
  Body,
  Controller,
  Get,
  Header,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Req,
} from '@nestjs/common';
import {
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type { Request } from 'express';
import {
  IdentifyIfSignedIn,
  Public,
} from '../../auth/decorators/public.decorator.js';
import { ErrorResponseDto } from '../../common/errors/error-response.dto.js';
import { EVENT_REGISTRATION_THROTTLE } from '../../common/throttling/profiles.js';
import {
  CreateRegistrationDto,
  PublicRegistrationDto,
} from './registration.dto.js';
import { RegistrationsService } from './registrations.service.js';

const error = (status: HttpStatus, description: string) =>
  ApiResponse({ status, type: ErrorResponseDto, description });

@ApiTags('events')
@Public()
@Controller('events/:slug')
@error(HttpStatus.NOT_FOUND, 'NOT_FOUND, also when registration is off.')
export class RegistrationsController {
  constructor(private readonly registrations: RegistrationsService) {}

  @Get('registration')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({
    summary: 'State of the registration and the form to show',
    description: 'The same as `registration` of the event, but never cached.',
  })
  @ApiOkResponse({ type: PublicRegistrationDto })
  state(@Param('slug') slug: string): Promise<PublicRegistrationDto> {
    return this.registrations.state(slug);
  }

  @Post('registrations')
  @IdentifyIfSignedIn()
  @HttpCode(HttpStatus.NO_CONTENT)
  @Throttle(EVENT_REGISTRATION_THROTTLE)
  @ApiOperation({
    summary: 'Register for the event',
    description:
      'A member who sends their token is linked to the registration. A confirmation email follows. A submission with the hidden field filled gets the same answer but is dropped.',
  })
  @ApiNoContentResponse({ description: 'Registered.' })
  @error(HttpStatus.BAD_REQUEST, 'VALIDATION_ERROR.')
  @error(
    HttpStatus.CONFLICT,
    'EVENT_CAPACITY_REACHED or EVENT_ALREADY_REGISTERED.',
  )
  @error(
    HttpStatus.UNPROCESSABLE_ENTITY,
    'EVENT_REGISTRATION_NOT_OPEN or SUBMITTED_TOO_FAST.',
  )
  @error(HttpStatus.TOO_MANY_REQUESTS, 'RATE_LIMITED.')
  register(
    @Param('slug') slug: string,
    @Body() dto: CreateRegistrationDto,
    @Req() request: Request,
  ): Promise<void> {
    return this.registrations.register(slug, dto, request.principal);
  }
}
