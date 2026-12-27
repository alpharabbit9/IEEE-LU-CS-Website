import { UnprocessableEntityException } from '@nestjs/common';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsInt, IsOptional, IsString, MaxLength, Min } from 'class-validator';
import { ErrorCode } from '../errors/error-codes.js';

/** Nobody reads a form and fills it in faster than this (ADR 0015 §1). */
export const MIN_FILL_TIME_MS = 3_000;

/** The two fields every public form sends so a script gives itself away. */
export class PublicFormDto {
  @ApiPropertyOptional({
    description:
      'Hidden from people on the form. Only a script fills it in; such a submission is dropped.',
  })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  extraInfo?: string;

  @ApiProperty({
    minimum: 0,
    description: 'Milliseconds between showing the form and sending it.',
  })
  @IsInt()
  @Min(0)
  elapsedMs!: number;
}

/**
 * True when the submission must be dropped with the normal answer, so the script learns nothing.
 * One that merely came too fast is refused openly: a person can send it again.
 */
export function isFromBot({ extraInfo, elapsedMs }: PublicFormDto): boolean {
  if (extraInfo) return true;
  if (elapsedMs < MIN_FILL_TIME_MS) {
    throw new UnprocessableEntityException({
      message: 'That was very quick. Please send it again.',
      code: ErrorCode.SUBMITTED_TOO_FAST,
    });
  }
  return false;
}
