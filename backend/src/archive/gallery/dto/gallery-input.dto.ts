import {
  ApiProperty,
  ApiPropertyOptional,
  OmitType,
  PartialType,
} from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayUnique,
  IsArray,
  IsBoolean,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { PageQueryDto } from '../../../common/http/page-query.dto.js';
import {
  OptionalDate,
  OptionalText,
  trimToNull,
} from '../../../common/validation/optional-fields.js';
import { MAX_ALBUM_ITEMS } from '../gallery.errors.js';

const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;
const blankToUndefined = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() || undefined : value;
const toYear = ({ value }: { value: unknown }) =>
  typeof value === 'string' && value.trim() ? Number(value) : undefined;

export class CreateAlbumDto {
  @ApiProperty({ minLength: 3, maxLength: 160 })
  @Transform(trim)
  @IsString()
  @MinLength(3)
  @MaxLength(160)
  title!: string;

  @OptionalText(2000)
  description?: string | null;

  @ApiProperty({ minimum: 1990, maximum: 2100 })
  @IsInt()
  @Min(1990)
  @Max(2100)
  year!: number;

  @ApiPropertyOptional({ type: String, format: 'uuid', nullable: true })
  @Transform(trimToNull)
  @IsOptional()
  @IsUUID()
  eventId?: string | null;
}

export class UpdateAlbumDto extends PartialType(CreateAlbumDto) {}

export class AdminAlbumsQueryDto extends PageQueryDto {
  @ApiPropertyOptional({ minimum: 1990, maximum: 2100 })
  @Transform(toYear)
  @IsOptional()
  @IsInt()
  @Min(1990)
  @Max(2100)
  year?: number;

  @ApiPropertyOptional({ description: 'Removed albums instead.' })
  @Transform(({ value }: { value: unknown }) => value === 'true')
  @IsBoolean()
  removed: boolean = false;
}

export class AlbumPageQueryDto {
  @ApiPropertyOptional({ description: '`nextCursor` of the previous page.' })
  @Transform(blankToUndefined)
  @IsOptional()
  @IsString()
  @MaxLength(400)
  cursor?: string;

  @ApiPropertyOptional({ minimum: 1, maximum: 60, default: 24 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(60)
  limit: number = 24;
}

export class AlbumsQueryDto extends AlbumPageQueryDto {
  @ApiPropertyOptional({ minimum: 1990, maximum: 2100 })
  @Transform(toYear)
  @IsOptional()
  @IsInt()
  @Min(1990)
  @Max(2100)
  year?: number;
}

export class EventSearchDto {
  @ApiPropertyOptional({ maxLength: 100 })
  @Transform(blankToUndefined)
  @IsOptional()
  @IsString()
  @MaxLength(100)
  search?: string;
}

export class RequestUploadsDto {
  @ApiProperty({ minimum: 1, maximum: 50, description: 'How many files.' })
  @IsInt()
  @Min(1)
  @Max(50)
  count!: number;
}

export class UpdateItemDto {
  @OptionalText(300)
  caption?: string | null;

  @OptionalText(300, 'What the picture shows, for people who cannot see it.')
  altText?: string | null;

  @OptionalDate('The day it was taken.')
  takenAt?: string | null;
}

export class AddPhotoDto extends UpdateItemDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  uploadId!: string;

  @ApiProperty({ minimum: 0 })
  @IsInt()
  @Min(0)
  @Max(1_000_000)
  displayOrder!: number;
}

export class AddVideoDto extends OmitType(UpdateItemDto, ['altText']) {
  @ApiProperty({
    maxLength: 500,
    description: 'Address of a video on YouTube or Vimeo.',
  })
  @Transform(trim)
  @IsString()
  @MaxLength(500)
  url!: string;
}

export class OrderItemsDto {
  @ApiProperty({
    type: [String],
    description: 'Every photo and video of the album, in the new order.',
  })
  @IsArray()
  @ArrayUnique()
  @ArrayMaxSize(MAX_ALBUM_ITEMS)
  @IsUUID(undefined, { each: true })
  itemIds!: string[];
}

export class SetCoverDto {
  @ApiProperty({
    type: String,
    format: 'uuid',
    nullable: true,
    description: 'A photo of this album. Null = the first one.',
  })
  @IsOptional()
  @IsUUID()
  itemId!: string | null;
}
