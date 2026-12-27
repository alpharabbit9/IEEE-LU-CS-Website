import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';
import {
  OptionalDate,
  OptionalText,
  OptionalUrl,
} from '../../../common/validation/optional-fields.js';
import { TeamMemberDto } from '../../people/contributor.dto.js';
import { TagNames } from '../../tags/tag-names.decorator.js';

const blankToUndefined = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() || undefined : value;

/** INN-01. The whole form is sent each time; the cover has its own route. */
export class ProjectInputDto {
  @ApiProperty({ minLength: 3, maxLength: 160 })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @MinLength(3)
  @MaxLength(160)
  title!: string;

  @ApiProperty({ minLength: 10, maxLength: 300 })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @MinLength(10, { message: 'Say in a sentence what it is.' })
  @MaxLength(300)
  summary!: string;

  @OptionalText(3000, 'Plain text; blank lines separate paragraphs.')
  description?: string | null;

  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  categoryId!: string;

  @OptionalUrl('Where the code is.')
  repoUrl?: string | null;

  @OptionalUrl('Where it can be tried.')
  demoUrl?: string | null;

  @OptionalDate('Needed before it is submitted, unless there is an end.')
  startedAt?: string | null;

  @OptionalDate('Empty while the project is going on.')
  completedAt?: string | null;

  @TagNames('What it is built with (INN-01).')
  techStack!: string[];

  @ApiProperty({ type: [TeamMemberDto], minItems: 1, maxItems: 20 })
  @IsArray()
  @ArrayMinSize(1, { message: 'Add at least one person.' })
  @ArrayMaxSize(20)
  @ValidateNested({ each: true })
  @Type(() => TeamMemberDto)
  team!: TeamMemberDto[];
}

export class ProjectsQueryDto {
  @ApiPropertyOptional({ description: 'Slug of a category.', maxLength: 200 })
  @Transform(blankToUndefined)
  @IsOptional()
  @IsString()
  @MaxLength(200)
  category?: string;

  @ApiPropertyOptional({ minimum: 1950, maximum: 2100 })
  @Transform(blankToUndefined)
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1950)
  @Max(2100)
  year?: number;

  @ApiPropertyOptional({
    description: 'Slug of a member of the team.',
    maxLength: 200,
  })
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
