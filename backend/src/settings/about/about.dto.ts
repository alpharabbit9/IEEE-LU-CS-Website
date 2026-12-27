import { ApiProperty } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayUnique,
  IsArray,
  IsIn,
  IsString,
  MaxLength,
  ValidateBy,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import { applyDecorators } from '@nestjs/common';
import { richTextToPlain } from '../../common/rich-text/rich-text.js';
import {
  ACTIVITY_KEYS,
  MAX_ACTIVITY_DESCRIPTION,
  MAX_SECTION_HTML,
  MAX_SECTION_TEXT,
} from './about-content.js';

const RichText = () =>
  applyDecorators(
    ApiProperty({
      type: String,
      nullable: true,
      description:
        'HTML limited to p, br, strong, em, h3, h4, ul, ol, li, blockquote and a. Anything else is removed. null or empty hides the section.',
    }),
    ValidateIf((_dto, value) => value !== null),
    IsString(),
    MaxLength(MAX_SECTION_HTML),
    ValidateBy({
      name: 'richTextLength',
      validator: {
        validate: (value: unknown) =>
          typeof value !== 'string' ||
          value.length > MAX_SECTION_HTML ||
          richTextToPlain(value).length <= MAX_SECTION_TEXT,
        defaultMessage: () =>
          `Use at most ${MAX_SECTION_TEXT} characters in this section.`,
      },
    }),
  );

export class AboutActivityInputDto {
  @ApiProperty({ enum: ACTIVITY_KEYS })
  @IsIn(ACTIVITY_KEYS)
  key!: string;

  @ApiProperty({ maxLength: MAX_ACTIVITY_DESCRIPTION })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().replace(/\s+/g, ' ') : value,
  )
  @IsString()
  @MaxLength(MAX_ACTIVITY_DESCRIPTION)
  description!: string;
}

/** The whole page content; every section is required so a stale client cannot clear one silently. */
export class UpdateAboutDto {
  @RichText()
  intro!: string | null;

  @RichText()
  affiliation!: string | null;

  @RichText()
  university!: string | null;

  @RichText()
  mission!: string | null;

  @RichText()
  vision!: string | null;

  @RichText()
  objectives!: string | null;

  @ApiProperty({ type: [AboutActivityInputDto] })
  @IsArray()
  @ArrayMaxSize(ACTIVITY_KEYS.length)
  @ArrayUnique((item: AboutActivityInputDto) => item?.key)
  @ValidateNested({ each: true })
  @Type(() => AboutActivityInputDto)
  activities!: AboutActivityInputDto[];
}

export class AboutActivityDto {
  @ApiProperty({ enum: ACTIVITY_KEYS })
  key!: string;

  @ApiProperty({ example: 'Technical Workshops' })
  title!: string;

  @ApiProperty({ type: String, nullable: true })
  description!: string | null;
}

/** Sanitised About content. A null section has no content and is not shown. */
export class AboutContentDto {
  @ApiProperty({ type: String, nullable: true })
  intro!: string | null;

  @ApiProperty({ type: String, nullable: true })
  affiliation!: string | null;

  @ApiProperty({ type: String, nullable: true })
  university!: string | null;

  @ApiProperty({ type: String, nullable: true })
  mission!: string | null;

  @ApiProperty({ type: String, nullable: true })
  vision!: string | null;

  @ApiProperty({ type: String, nullable: true })
  objectives!: string | null;

  @ApiProperty({
    type: [AboutActivityDto],
    description: 'Always the nine "What We Do" cards (ABT-03), in order.',
  })
  activities!: AboutActivityDto[];
}

export class AdminAboutContentDto extends AboutContentDto {
  @ApiProperty({
    type: String,
    format: 'date-time',
    nullable: true,
    description: 'Null while the page has never been edited.',
  })
  updatedAt!: string | null;
}
