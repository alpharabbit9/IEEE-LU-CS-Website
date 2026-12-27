import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsOptional, IsUUID } from 'class-validator';
import {
  OptionalText,
  trimToNull,
} from '../../common/validation/optional-fields.js';

/** One person behind a project or publication: a member, or anybody else by name (INN-02, PUB-02). */
export class ContributorDto {
  @ApiPropertyOptional({ type: String, format: 'uuid', nullable: true })
  @Transform(trimToNull)
  @IsOptional()
  @IsUUID()
  memberId?: string | null;

  @OptionalText(120, 'For someone who is not a member of the chapter.')
  externalName?: string | null;
}

export class TeamMemberDto extends ContributorDto {
  @OptionalText(80, 'What they did, for example "Hardware".')
  role?: string | null;
}

const nullable = { type: String, nullable: true } as const;

/** Links to a profile only while there is a public one. */
export class PublicContributorDto {
  @ApiProperty(nullable) slug!: string | null;
  @ApiProperty() fullName!: string;
  @ApiProperty(nullable) photoUrl!: string | null;
}

/** For the form. */
export class ContributorRecordDto {
  @ApiProperty(nullable) memberId!: string | null;
  @ApiProperty() name!: string;
}
