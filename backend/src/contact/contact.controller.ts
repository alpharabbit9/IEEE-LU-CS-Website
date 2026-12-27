import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import {
  ApiNoContentResponse,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { Public } from '../auth/decorators/public.decorator.js';
import { ErrorResponseDto } from '../common/errors/error-response.dto.js';
import { PUBLIC_WRITE_THROTTLE } from '../common/throttling/profiles.js';
import { ContactService } from './contact.service.js';
import { CreateContactMessageDto } from './dto/create-contact-message.dto.js';

const error = (status: HttpStatus, description: string) =>
  ApiResponse({ status, type: ErrorResponseDto, description });

@ApiTags('contact')
@Public()
@Controller('contact')
export class ContactController {
  constructor(private readonly contact: ContactService) {}

  @Post()
  @HttpCode(HttpStatus.NO_CONTENT)
  @Throttle(PUBLIC_WRITE_THROTTLE)
  @ApiOperation({
    summary: 'Send a message to the chapter (CON-02)',
    description:
      'Stored, then emailed to `chapter.email`. A message with the hidden field filled gets the same answer but is dropped.',
  })
  @ApiNoContentResponse({ description: 'Received.' })
  @error(HttpStatus.BAD_REQUEST, 'VALIDATION_ERROR.')
  @error(HttpStatus.UNPROCESSABLE_ENTITY, 'SUBMITTED_TOO_FAST.')
  @error(HttpStatus.TOO_MANY_REQUESTS, 'RATE_LIMITED.')
  submit(@Body() dto: CreateContactMessageDto): Promise<void> {
    return this.contact.submit(dto);
  }
}
