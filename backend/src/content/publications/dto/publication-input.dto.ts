import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsInt,
  IsISO8601,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';
import { OptionalUrl } from '../../../common/validation/optional-fields.js';
import { ContributorDto } from '../../people/contributor.dto.js';
import { DOI, normaliseDoi } from '../doi.js';

const blankToUndefined = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() || undefined : value;

const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

/** PUB-01..03. The whole form is sent each time; the PDF has its own route. */
export class PublicationInputDto {
  @ApiProperty({ minLength: 3, maxLength: 300 })
  @Transform(trim)
  @IsString()
  @MinLength(3)
  @MaxLength(300)
  title!: string;

  @ApiProperty({ minLength: 20, maxLength: 5000 })
  @Transform(trim)
  @IsString()
  @MinLength(20, { message: 'Add the abstract.' })
  @MaxLength(5000)
  abstract!: string;

  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  typeId!: string;

  @ApiProperty({
    minLength: 2,
    maxLength: 300,
    description: 'Journal, conference, repository or university.',
  })
  @Transform(trim)
  @IsString()
  @MinLength(2, { message: 'Say where it appeared.' })
  @MaxLength(300)
  venue!: string;

  @ApiProperty({ format: 'date', description: 'Not in the future.' })
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'Use a date like 2026-01-31.' })
  @IsISO8601({ strict: true }, { message: 'This date does not exist.' })
  publicationDate!: string;

  @ApiPropertyOptional({
    type: String,
    nullable: true,
    example: '10.1109/5.771073',
    description: 'As a name or as a doi.org address; stored as the name.',
  })
  @Transform(normaliseDoi)
  @IsOptional()
  @Matches(DOI, { message: 'A DOI looks like 10.1109/5.771073.' })
  @MaxLength(200)
  doi?: string | null;

  @OptionalUrl('The page on IEEE Xplore.')
  @Matches(/^https:\/\/ieeexplore\.ieee\.org\//, {
    message: 'Use an address on ieeexplore.ieee.org.',
  })
  xploreUrl?: string | null;

  @ApiProperty({
    type: [ContributorDto],
    minItems: 1,
    maxItems: 30,
    description: 'In the order they are printed (PUB-02).',
  })
  @IsArray()
  @ArrayMinSize(1, { message: 'Add at least one author.' })
  @ArrayMaxSize(30)
  @ValidateNested({ each: true })
  @Type(() => ContributorDto)
  authors!: ContributorDto[];
}

export class PdfConfirmationDto {
  @ApiProperty()
  @IsBoolean()
  confirmed!: boolean;
}

export class PublicationsQueryDto {
  @ApiPropertyOptional({ description: 'Code of a publication type.' })
  @Transform(blankToUndefined)
  @IsOptional()
  @Matches(/^[A-Z_]{1,40}$/)
  type?: string;

  @ApiPropertyOptional({ minimum: 1950, maximum: 2100 })
  @Transform(blankToUndefined)
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1950)
  @Max(2100)
  year?: number;

  @ApiPropertyOptional({
    description: 'Slug of a member among the authors.',
    maxLength: 200,
  })
  @Transform(blankToUndefined)
  @IsOptional()
  @IsString()
  @MaxLength(200)
  author?: string;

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
