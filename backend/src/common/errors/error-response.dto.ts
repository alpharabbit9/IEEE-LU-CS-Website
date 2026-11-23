import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ErrorCode } from './error-codes.js';

export class ValidationDetailDto {
  @ApiProperty({
    example: 'email',
    description: 'Dotted path of the invalid field.',
  })
  field!: string;

  @ApiProperty({ type: [String], example: ['email must be an email'] })
  messages!: string[];
}

/** The single error envelope every failing request returns. */
export class ErrorResponseDto {
  @ApiProperty({ example: 400 })
  statusCode!: number;

  @ApiProperty({
    enum: Object.values(ErrorCode),
    example: ErrorCode.VALIDATION_ERROR,
  })
  code!: string;

  @ApiProperty({ example: 'Validation failed' })
  message!: string;

  @ApiPropertyOptional({
    type: [ValidationDetailDto],
    description: 'Present for validation errors.',
  })
  details?: ValidationDetailDto[];

  @ApiProperty({
    nullable: true,
    type: String,
    example: '0b6f6f1e-52d0-4c1f-8f0b-1c6d0a1b2c3d',
  })
  requestId!: string | null;

  @ApiProperty({ example: '2026-09-30T09:00:00.000Z' })
  timestamp!: string;

  @ApiProperty({ example: '/api/v1/health' })
  path!: string;
}
