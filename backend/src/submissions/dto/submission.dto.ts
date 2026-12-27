import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsIn,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';
import { PageQueryDto } from '../../common/http/page-query.dto.js';
import { CONTENT_TYPES, type ContentType } from '../content-adapter.js';
import {
  REVIEWABLE_STATUSES,
  SUBMISSION_STATUSES,
  type SubmissionStatus,
} from '../submission-status.js';

const nullableText = { type: String, nullable: true } as const;
const nullableTime = { ...nullableText, format: 'date-time' } as const;
const blankToUndefined = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() || undefined : value;

/** SUB-03: what the author sees in their list. */
export class MySubmissionDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty({ enum: CONTENT_TYPES }) contentType!: ContentType;
  @ApiProperty({ format: 'uuid' }) contentId!: string;
  @ApiProperty() title!: string;
  @ApiProperty({ enum: SUBMISSION_STATUSES }) status!: SubmissionStatus;
  @ApiProperty({ ...nullableText, description: 'From the last decision.' })
  feedback!: string | null;
  @ApiProperty(nullableTime) submittedAt!: string | null;
  @ApiProperty({ format: 'date-time' }) updatedAt!: string;
}

export class SubmissionAuthorDto {
  @ApiProperty({ format: 'uuid' }) memberId!: string;
  @ApiProperty() name!: string;
}

/** One row of the review queue (SUB-07). */
export class SubmissionRowDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty({ enum: CONTENT_TYPES }) contentType!: ContentType;
  @ApiProperty({ format: 'uuid' }) contentId!: string;
  @ApiProperty() title!: string;
  @ApiProperty({ enum: REVIEWABLE_STATUSES }) status!: SubmissionStatus;
  @ApiProperty({ type: SubmissionAuthorDto }) author!: SubmissionAuthorDto;
  @ApiProperty(nullableTime) submittedAt!: string | null;
}

export class SubmissionListDto {
  @ApiProperty({ type: [SubmissionRowDto] }) items!: SubmissionRowDto[];
  @ApiProperty() total!: number;
  @ApiProperty() page!: number;
  @ApiProperty() pageSize!: number;
}

export class SubmissionHistoryDto {
  @ApiProperty({ ...nullableText, enum: SUBMISSION_STATUSES })
  from!: SubmissionStatus | null;
  @ApiProperty({ enum: SUBMISSION_STATUSES }) to!: SubmissionStatus;
  @ApiProperty(nullableText) changedBy!: string | null;
  @ApiProperty({ format: 'date-time' }) changedAt!: string;
  @ApiProperty(nullableText) feedback!: string | null;
}

export class SubmissionDetailDto extends SubmissionRowDto {
  @ApiProperty(nullableText) feedback!: string | null;
  @ApiProperty({
    description:
      'Whether the caller may approve it, archive it and bring it back.',
  })
  canPublish!: boolean;
  @ApiProperty({ type: [SubmissionHistoryDto], description: 'Latest first.' })
  history!: SubmissionHistoryDto[];
}

export class SubmissionsQueryDto extends PageQueryDto {
  @ApiPropertyOptional({ enum: CONTENT_TYPES })
  @Transform(blankToUndefined)
  @IsOptional()
  @IsIn(CONTENT_TYPES)
  type?: ContentType;

  @ApiPropertyOptional({
    enum: REVIEWABLE_STATUSES,
    description: 'Left out: everything that waits for a reviewer.',
  })
  @Transform(blankToUndefined)
  @IsOptional()
  @IsIn(REVIEWABLE_STATUSES)
  status?: SubmissionStatus;
}

export class FeedbackDto {
  @ApiProperty({ minLength: 3, maxLength: 2000 })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @MinLength(3, { message: 'Tell the author why.' })
  @MaxLength(2000)
  feedback!: string;
}
