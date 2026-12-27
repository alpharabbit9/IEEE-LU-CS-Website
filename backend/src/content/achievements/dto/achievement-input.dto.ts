import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsISO8601,
  IsOptional,
  IsString,
  IsUrl,
  IsUUID,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  OptionalText,
  trimToNull,
} from '../../../common/validation/optional-fields.js';

/** ACH-02. The whole form is sent each time. The proof file has its own route. */
export class AchievementInputDto {
  @ApiProperty({ minLength: 3, maxLength: 160 })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @MinLength(3)
  @MaxLength(160)
  title!: string;

  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  categoryId!: string;

  @OptionalText(80, 'For example "1st place".')
  rank?: string | null;

  @OptionalText(160, 'Who gave it.')
  issuer?: string | null;

  @OptionalText(160, 'The competition or event.')
  eventName?: string | null;

  @ApiProperty({ format: 'date', description: 'Not in the future.' })
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'Use a date like 2026-01-31.' })
  @IsISO8601({ strict: true }, { message: 'This date does not exist.' })
  achievementDate!: string;

  @OptionalText(1000)
  description?: string | null;

  @ApiPropertyOptional({
    type: String,
    nullable: true,
    maxLength: 500,
    description: 'A page that proves it. For reviewers only.',
  })
  @Transform(trimToNull)
  @IsOptional()
  @IsUrl(
    { protocols: ['http', 'https'], require_protocol: true },
    { message: 'Use a full address, starting with https://.' },
  )
  @MaxLength(500)
  proofUrl?: string | null;

  @ApiPropertyOptional({
    type: String,
    format: 'uuid',
    nullable: true,
    description: 'A published project the member worked on (ACH-02).',
  })
  @Transform(trimToNull)
  @IsOptional()
  @IsUUID()
  projectId?: string | null;
}

/** An official achievement an admin records for a member. */
export class OfficialAchievementDto extends AchievementInputDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  memberId!: string;
}

export class AchievementVisibilityDto {
  @ApiProperty()
  @IsBoolean()
  isPublic!: boolean;
}
