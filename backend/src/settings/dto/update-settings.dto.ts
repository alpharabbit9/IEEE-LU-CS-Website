import { ApiProperty } from '@nestjs/swagger';
import { IsObject } from 'class-validator';

/**
 * Keys map to the new value; `null` or blank clears an optional setting. Each key's own validator
 * runs in the service, which knows the registry (400 `VALIDATION_ERROR`, field `values.<key>`).
 */
export class UpdateSettingsDto {
  @ApiProperty({
    type: 'object',
    additionalProperties: { type: 'string', nullable: true },
    example: { 'chapter.email': 'cs@example.org', 'chapter.address': null },
  })
  @IsObject()
  values!: Record<string, unknown>;
}
