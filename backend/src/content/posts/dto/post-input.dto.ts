import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { TagNames } from '../../tags/tag-names.decorator.js';

const blankToUndefined = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() || undefined : value;

/** POST-01..03. The whole form is sent each time; the cover has its own route. */
export class PostInputDto {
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
  typeId!: string;

  @ApiProperty({
    maxLength: 50_000,
    description:
      'HTML. Everything outside the allowed set is removed; pictures must come from POST /me/posts/images.',
  })
  @IsString()
  @MaxLength(50_000, { message: 'This text is too long.' })
  body!: string;

  @TagNames()
  tags!: string[];
}

export class PostsQueryDto {
  @ApiPropertyOptional({ description: 'Code of a post type.' })
  @Transform(blankToUndefined)
  @IsOptional()
  @Matches(/^[A-Z_]{1,40}$/)
  type?: string;

  @ApiPropertyOptional({ description: 'Slug of a tag.', maxLength: 100 })
  @Transform(blankToUndefined)
  @IsOptional()
  @IsString()
  @MaxLength(100)
  tag?: string;

  @ApiPropertyOptional({ description: 'Slug of a member.', maxLength: 200 })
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
