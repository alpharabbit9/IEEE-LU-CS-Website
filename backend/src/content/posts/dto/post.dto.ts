import { ApiProperty } from '@nestjs/swagger';
import {
  SUBMISSION_STATUSES,
  type SubmissionStatus,
} from '../../../submissions/submission-status.js';

const nullable = { type: String, nullable: true } as const;

export class PostTypeDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty({ example: 'TECHNICAL_ARTICLE' }) code!: string;
  @ApiProperty() name!: string;
}

class TypeNameDto {
  @ApiProperty({ example: 'TECHNICAL_ARTICLE' }) code!: string;
  @ApiProperty() name!: string;
}

class SlugNameDto {
  @ApiProperty() slug!: string;
  @ApiProperty() name!: string;
}

/** SUB-06. Without a public profile only the name is left. */
export class PostAuthorDto {
  @ApiProperty(nullable) slug!: string | null;
  @ApiProperty() fullName!: string;
  @ApiProperty(nullable) photoUrl!: string | null;
}

export class PublicPostCardDto {
  @ApiProperty() slug!: string;
  @ApiProperty() title!: string;
  @ApiProperty() excerpt!: string;
  @ApiProperty(nullable) coverUrl!: string | null;
  @ApiProperty() readingTimeMinutes!: number;
  @ApiProperty({ format: 'date-time' }) publishedAt!: string;
  @ApiProperty({ type: TypeNameDto }) type!: TypeNameDto;
  @ApiProperty({ type: [SlugNameDto] }) tags!: SlugNameDto[];
  @ApiProperty({ type: PostAuthorDto }) author!: PostAuthorDto;
}

export class PublicPostDto extends PublicPostCardDto {
  @ApiProperty({ description: 'Sanitised HTML.' }) body!: string;
  @ApiProperty({
    type: [PublicPostCardDto],
    description: 'Shared tags first, then the same type (POST-04). At most 3.',
  })
  related!: PublicPostCardDto[];
}

export class PublicPostListDto {
  @ApiProperty({ type: [PublicPostCardDto] }) items!: PublicPostCardDto[];
  @ApiProperty(nullable) nextCursor!: string | null;
  @ApiProperty() total!: number;
}

export class PostFiltersDto {
  @ApiProperty({ type: [TypeNameDto] }) types!: TypeNameDto[];
  @ApiProperty({ type: [SlugNameDto], description: 'Most used first.' })
  tags!: SlugNameDto[];
}

/** For its author and for reviewers. */
export class PostRecordDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty() slug!: string;
  @ApiProperty() title!: string;
  @ApiProperty({ type: PostTypeDto }) type!: PostTypeDto;
  @ApiProperty() excerpt!: string;
  @ApiProperty({ description: 'Sanitised HTML.' }) body!: string;
  @ApiProperty(nullable) coverUrl!: string | null;
  @ApiProperty({ type: [String] }) tags!: string[];
  @ApiProperty() readingTimeMinutes!: number;
  @ApiProperty({ enum: SUBMISSION_STATUSES }) status!: SubmissionStatus;
}

export class MyPostDto extends PostRecordDto {
  @ApiProperty({ format: 'uuid' }) submissionId!: string;
  @ApiProperty(nullable) feedback!: string | null;
}

export class PostImageDto {
  @ApiProperty({ description: 'To be used as `src` in the body of a post.' })
  url!: string;
}
