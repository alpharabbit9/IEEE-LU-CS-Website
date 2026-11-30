import { ApiProperty } from '@nestjs/swagger';
import type { SettingKind } from '../settings-registry.js';

export class AdminSettingDto {
  @ApiProperty({ example: 'chapter.email' })
  key!: string;

  @ApiProperty({ type: String, nullable: true })
  value!: string | null;

  @ApiProperty()
  description!: string;

  @ApiProperty({
    enum: ['text', 'email', 'https-url'],
    description: 'How the value is validated; which input to show.',
  })
  kind!: SettingKind;

  @ApiProperty()
  maxLength!: number;

  @ApiProperty({ description: 'Returned by GET /settings/public.' })
  isPublic!: boolean;

  @ApiProperty({ description: 'A required setting cannot be cleared.' })
  isRequired!: boolean;

  @ApiProperty({
    type: String,
    format: 'date-time',
    nullable: true,
    description: 'Null while the setting has never been set.',
  })
  updatedAt!: string | null;
}

export class AdminSettingListDto {
  @ApiProperty({ type: [AdminSettingDto] })
  items!: AdminSettingDto[];
}
