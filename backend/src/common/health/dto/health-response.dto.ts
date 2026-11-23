import { ApiProperty } from '@nestjs/swagger';

export class HealthResponseDto {
  @ApiProperty({ enum: ['ok', 'error'], example: 'ok' })
  status!: 'ok' | 'error';

  @ApiProperty({
    enum: ['up', 'down'],
    example: 'up',
    description: 'Result of a `SELECT 1` ping.',
  })
  db!: 'up' | 'down';

  @ApiProperty({ example: '2026-09-30T09:00:00.000Z' })
  timestamp!: string;
}
