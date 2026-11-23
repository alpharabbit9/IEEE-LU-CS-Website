import { ValidationPipe } from '@nestjs/common';
import { validationException } from '../errors/validation-details.js';

/** Global pipe: strips and rejects unknown properties, converts payloads to DTO instances. */
export function createValidationPipe(): ValidationPipe {
  return new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
    exceptionFactory: validationException,
  });
}
