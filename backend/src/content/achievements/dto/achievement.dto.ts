import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import {
  SUBMISSION_STATUSES,
  type SubmissionStatus,
} from '../../../submissions/submission-status.js';
import { ProjectOptionDto } from '../../projects/dto/project.dto.js';

const nullable = { type: String, nullable: true } as const;
const blankToUndefined = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() || undefined : value;

export class AchievementCategoryDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty() slug!: string;
  @ApiProperty() name!: string;
}

class CategoryNameDto {
  @ApiProperty() slug!: string;
  @ApiProperty() name!: string;
}

export class AchievementAuthorDto {
  @ApiProperty() slug!: string;
  @ApiProperty() fullName!: string;
  @ApiProperty(nullable) photoUrl!: string | null;
}

class RelatedProjectDto {
  @ApiProperty() slug!: string;
  @ApiProperty() title!: string;
}

/** What anyone may see. Neither the proof file nor the proof link is here (ACH-04). */
export class PublicAchievementDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty() title!: string;
  @ApiProperty({ type: CategoryNameDto }) category!: CategoryNameDto;
  @ApiProperty(nullable) rank!: string | null;
  @ApiProperty(nullable) issuer!: string | null;
  @ApiProperty(nullable) eventName!: string | null;
  @ApiProperty({ format: 'date' }) achievementDate!: string;
  @ApiProperty(nullable) description!: string | null;
  @ApiProperty({
    type: RelatedProjectDto,
    nullable: true,
    description: 'Only while that project is public.',
  })
  project!: RelatedProjectDto | null;
}

export class PublicAchievementCardDto extends PublicAchievementDto {
  @ApiProperty({ type: AchievementAuthorDto }) author!: AchievementAuthorDto;
}

export class PublicAchievementListDto {
  @ApiProperty({ type: [PublicAchievementCardDto] })
  items!: PublicAchievementCardDto[];
  @ApiProperty(nullable) nextCursor!: string | null;
  @ApiProperty() total!: number;
}

export class AchievementFiltersDto {
  @ApiProperty({ type: [Number], description: 'Latest first.' })
  years!: number[];
  @ApiProperty({ type: [CategoryNameDto] }) categories!: CategoryNameDto[];
  @ApiProperty({ type: [CategoryNameDto], description: 'By slug and name.' })
  members!: CategoryNameDto[];
}

/** For its author and for reviewers. */
export class AchievementRecordDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty() title!: string;
  @ApiProperty({ type: AchievementCategoryDto })
  category!: AchievementCategoryDto;
  @ApiProperty(nullable) rank!: string | null;
  @ApiProperty(nullable) issuer!: string | null;
  @ApiProperty(nullable) eventName!: string | null;
  @ApiProperty({ format: 'date' }) achievementDate!: string;
  @ApiProperty(nullable) description!: string | null;
  @ApiProperty(nullable) proofUrl!: string | null;
  @ApiProperty({ description: 'The file itself is only for reviewers.' })
  hasProofFile!: boolean;
  @ApiProperty({ type: ProjectOptionDto, nullable: true })
  project!: ProjectOptionDto | null;
  @ApiProperty({ format: 'uuid' }) memberId!: string;
  @ApiProperty({ enum: SUBMISSION_STATUSES }) status!: SubmissionStatus;
}

export class MyAchievementDto extends AchievementRecordDto {
  @ApiProperty({ format: 'uuid' }) submissionId!: string;
  @ApiProperty(nullable) feedback!: string | null;
  @ApiProperty({ description: 'My own choice (PRIV-04).' }) isPublic!: boolean;
}

export class ProofLinkDto {
  @ApiProperty({ description: 'Works for five minutes.' }) url!: string;
}

export class AchievementsQueryDto {
  @ApiPropertyOptional({ minimum: 1950, maximum: 2100 })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' && value.trim() ? Number(value) : undefined,
  )
  @IsOptional()
  @IsInt()
  @Min(1950)
  @Max(2100)
  year?: number;

  @ApiPropertyOptional({ description: 'Slug of a category.', maxLength: 100 })
  @Transform(blankToUndefined)
  @IsOptional()
  @IsString()
  @MaxLength(100)
  category?: string;

  @ApiPropertyOptional({ description: 'Slug of a member.', maxLength: 200 })
  @Transform(blankToUndefined)
  @IsOptional()
  @IsString()
  @MaxLength(200)
  member?: string;

  @ApiPropertyOptional({ maxLength: 400 })
  @Transform(blankToUndefined)
  @IsOptional()
  @IsString()
  @MaxLength(400)
  cursor?: string;

  @ApiPropertyOptional({ minimum: 1, maximum: 48, default: 12 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(48)
  limit: number = 12;
}
