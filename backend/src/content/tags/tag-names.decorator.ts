import { applyDecorators } from '@nestjs/common';
import { ApiProperty } from '@nestjs/swagger';
import { ArrayMaxSize, IsArray, IsString, MaxLength } from 'class-validator';
import { MAX_TAG_LENGTH, MAX_TAGS } from './tag-name.js';

/** The tags of a form, by name. */
export const TagNames = (description?: string) =>
  applyDecorators(
    ApiProperty({ type: [String], maxItems: MAX_TAGS, description }),
    IsArray(),
    ArrayMaxSize(MAX_TAGS, { message: `Use at most ${MAX_TAGS} tags.` }),
    IsString({ each: true }),
    MaxLength(MAX_TAG_LENGTH, {
      each: true,
      message: `A tag has at most ${MAX_TAG_LENGTH} characters.`,
    }),
  );
