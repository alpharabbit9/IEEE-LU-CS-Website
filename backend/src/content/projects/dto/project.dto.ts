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
const nullableDate = { ...nullable, format: 'date' } as const;

export class ProjectCategoryDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty() slug!: string;
  @ApiProperty() name!: string;
}

export class ProjectOptionDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty() title!: string;
}

class SlugNameDto {
  @ApiProperty() slug!: string;
  @ApiProperty() name!: string;
}

export class PublicTeamMemberDto extends PublicContributorDto {
  @ApiProperty(nullable) role!: string | null;
}

export class PublicProjectDto {
  @ApiProperty() slug!: string;
  @ApiProperty() title!: string;
  @ApiProperty() summary!: string;
  @ApiProperty(nullable) description!: string | null;
  @ApiProperty({ type: SlugNameDto }) category!: SlugNameDto;
  @ApiProperty(nullable) coverUrl!: string | null;
  @ApiProperty(nullable) repoUrl!: string | null;
  @ApiProperty(nullable) demoUrl!: string | null;
  @ApiProperty(nullableDate) startedAt!: string | null;
  @ApiProperty(nullableDate) completedAt!: string | null;
  @ApiProperty({ type: [String] }) techStack!: string[];
  @ApiProperty({ type: [PublicTeamMemberDto] }) team!: PublicTeamMemberDto[];
}

export class PublicProjectListDto {
  @ApiProperty({ type: [PublicProjectDto] }) items!: PublicProjectDto[];
  @ApiProperty(nullable) nextCursor!: string | null;
  @ApiProperty() total!: number;
}

export class ProjectFiltersDto {
  @ApiProperty({ type: [Number], description: 'Latest first.' })
  years!: number[];
  @ApiProperty({ type: [SlugNameDto] }) categories!: SlugNameDto[];
  @ApiProperty({ type: [SlugNameDto] }) members!: SlugNameDto[];
}

export class TeamRecordDto extends ContributorRecordDto {
  @ApiProperty(nullable) role!: string | null;
}

/** For its author and for reviewers. */
export class ProjectRecordDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty() slug!: string;
  @ApiProperty() title!: string;
  @ApiProperty() summary!: string;
  @ApiProperty(nullable) description!: string | null;
  @ApiProperty({ type: ProjectCategoryDto }) category!: ProjectCategoryDto;
  @ApiProperty(nullable) coverUrl!: string | null;
  @ApiProperty(nullable) repoUrl!: string | null;
  @ApiProperty(nullable) demoUrl!: string | null;
  @ApiProperty(nullableDate) startedAt!: string | null;
  @ApiProperty(nullableDate) completedAt!: string | null;
  @ApiProperty({ type: [String] }) techStack!: string[];
  @ApiProperty({ type: [TeamRecordDto] }) team!: TeamRecordDto[];
  @ApiProperty({ enum: SUBMISSION_STATUSES }) status!: SubmissionStatus;
}

export class MyProjectDto extends ProjectRecordDto {
  @ApiProperty({ format: 'uuid' }) submissionId!: string;
  @ApiProperty(nullable) feedback!: string | null;
}
