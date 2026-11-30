import { ApiProperty } from '@nestjs/swagger';

/**
 * Public chapter details (FOOT-01). Every public registry key is present, `null` when unset, so the
 * shape is stable for the frontend. No other key ever appears.
 */
export class PublicSiteSettingsDto {
  @ApiProperty({
    type: 'object',
    additionalProperties: { type: 'string', nullable: true },
    example: {
      'chapter.name':
        'IEEE Computer Society Leading University Student Branch Chapter',
      'chapter.email': null,
    },
  })
  values!: Record<string, string | null>;
}
