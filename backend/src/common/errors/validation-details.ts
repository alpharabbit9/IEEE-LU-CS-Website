import { BadRequestException, ValidationError } from '@nestjs/common';

export interface ValidationDetail {
  field: string;
  messages: string[];
}

/** Flattens class-validator's nested error tree into one entry per invalid field. */
export function toValidationDetails(
  errors: ValidationError[],
  parent = '',
): ValidationDetail[] {
  return errors.flatMap((error) => {
    const field = parent ? `${parent}.${error.property}` : error.property;
    const own = error.constraints
      ? [{ field, messages: Object.values(error.constraints) }]
      : [];
    return [...own, ...toValidationDetails(error.children ?? [], field)];
  });
}

export function validationException(
  errors: ValidationError[],
): BadRequestException {
  return new BadRequestException({
    message: 'Validation failed',
    details: toValidationDetails(errors),
  });
}
