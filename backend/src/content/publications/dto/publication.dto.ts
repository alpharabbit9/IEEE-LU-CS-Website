import { ApiProperty } from '@nestjs/swagger';
import {
  SUBMISSION_STATUSES,
  type SubmissionStatus,
} from '../../../submissions/submission-status.js';
import {
  ContributorRecordDto,
  PublicContributorDto,
} from '../../people/contributor.dto.js';

const nullable = { type: String, nullable: true } as const;

export class PublicationTypeDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty({ example: 'JOURNAL' }) code!: string;
  @ApiProperty() name!: string;
}

class TypeNameDto {
  @ApiProperty({ example: 'JOURNAL' }) code!: string;
  @ApiProperty() name!: string;
}

class SlugNameDto {
  @ApiProperty() slug!: string;
  @ApiProperty() name!: string;
}

export class PublicPublicationDto {
  @ApiProperty() slug!: string;
  @ApiProperty() title!: string;
  @ApiProperty() abstract!: string;
  @ApiProperty({ type: TypeNameDto }) type!: TypeNameDto;
  @ApiProperty() venue!: string;
  @ApiProperty({ format: 'date' }) publicationDate!: string;
  @ApiProperty(nullable) doi!: string | null;
  @ApiProperty(nullable) xploreUrl!: string | null;
  @ApiProperty({ description: 'Only when the chapter may share it (PUB-04).' })
  hasPdf!: boolean;
  @ApiProperty({ type: [PublicContributorDto], description: 'In order.' })
  authors!: PublicContributorDto[];
  @ApiProperty({ description: 'IEEE style (PUB-05).' }) citation!: string;
}

export class PublicPublicationListDto {
  @ApiProperty({ type: [PublicPublicationDto] }) items!: PublicPublicationDto[];
  @ApiProperty(nullable) nextCursor!: string | null;
  @ApiProperty() total!: number;
}

export class PublicationFiltersDto {
  @ApiProperty({ type: [Number], description: 'Latest first.' })
  years!: number[];
  @ApiProperty({ type: [TypeNameDto] }) types!: TypeNameDto[];
  @ApiProperty({ type: [SlugNameDto] }) authors!: SlugNameDto[];
}

/** For its author and for reviewers. Never the place of the PDF, only whether there is one. */
export class PublicationRecordDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty() slug!: string;
  @ApiProperty() title!: string;
  @ApiProperty() abstract!: string;
  @ApiProperty({ type: PublicationTypeDto }) type!: PublicationTypeDto;
  @ApiProperty() venue!: string;
  @ApiProperty({ format: 'date' }) publicationDate!: string;
  @ApiProperty(nullable) doi!: string | null;
  @ApiProperty(nullable) xploreUrl!: string | null;
  @ApiProperty() hasPdf!: boolean;
  @ApiProperty() pdfRedistributionConfirmed!: boolean;
  @ApiProperty({ type: [ContributorRecordDto] })
  authors!: ContributorRecordDto[];
  @ApiProperty() citation!: string;
  @ApiProperty({ enum: SUBMISSION_STATUSES }) status!: SubmissionStatus;
}

export class MyPublicationDto extends PublicationRecordDto {
  @ApiProperty({ format: 'uuid' }) submissionId!: string;
  @ApiProperty(nullable) feedback!: string | null;
}

export class PdfLinkDto {
  @ApiProperty({ description: 'Works for five minutes.' }) url!: string;
}
