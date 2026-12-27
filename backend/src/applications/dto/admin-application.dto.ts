import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Length,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { ApplicationStatus } from '../../generated/prisma/enums.js';

const STATUSES = Object.values(ApplicationStatus);
export const APPLICATION_FILTERS = ['OPEN', ...STATUSES] as const;
export const APPLICATION_SORTS = ['newest', 'oldest'] as const;

export class ListApplicationsQueryDto {
  @ApiPropertyOptional({
    enum: APPLICATION_FILTERS,
    description: 'OPEN is SUBMITTED and UNDER_REVIEW together.',
  })
  @IsOptional()
  @IsIn(APPLICATION_FILTERS)
  status?: (typeof APPLICATION_FILTERS)[number];

  @ApiPropertyOptional({
    description: 'Part of the name, email address or student ID.',
  })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @MaxLength(100)
  search?: string;

  @ApiPropertyOptional({ enum: APPLICATION_SORTS, default: 'newest' })
  @IsOptional()
  @IsIn(APPLICATION_SORTS)
  sort: (typeof APPLICATION_SORTS)[number] = 'newest';

  @ApiPropertyOptional({ minimum: 1, default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page: number = 1;

  @ApiPropertyOptional({ minimum: 1, maximum: 100, default: 20 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  pageSize: number = 20;
}

export class RejectApplicationDto {
  @ApiProperty({
    minLength: 3,
    maxLength: 1000,
    description: 'Why. Kept for the records; the applicant never sees it.',
  })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @Length(3, 1000)
  note!: string;
}

export class ApplicationSummaryDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty()
  name!: string;

  @ApiProperty()
  email!: string;

  @ApiProperty()
  department!: string;

  @ApiProperty()
  batch!: string;

  @ApiProperty({ enum: STATUSES })
  status!: ApplicationStatus;

  @ApiProperty({ format: 'date-time' })
  createdAt!: string;
}

export class ApplicationListDto {
  @ApiProperty({ type: [ApplicationSummaryDto] })
  items!: ApplicationSummaryDto[];

  @ApiProperty()
  total!: number;

  @ApiProperty()
  page!: number;

  @ApiProperty()
  pageSize!: number;
}

export class ApplicationDetailDto extends ApplicationSummaryDto {
  @ApiProperty()
  phone!: string;

  @ApiProperty()
  studentId!: string;

  @ApiProperty({ type: String, nullable: true })
  ieeeMembershipNumber!: string | null;

  @ApiProperty()
  interests!: string;

  @ApiProperty()
  motivation!: string;

  @ApiProperty({
    type: String,
    nullable: true,
    description: 'Name of the admin who last moved the application on.',
  })
  reviewedBy!: string | null;

  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  reviewedAt!: string | null;

  @ApiProperty({ type: String, nullable: true })
  reviewNotes!: string | null;
}
