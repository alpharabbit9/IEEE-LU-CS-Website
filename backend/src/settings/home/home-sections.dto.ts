import { ApiProperty } from '@nestjs/swagger';
import { ArrayMaxSize, ArrayUnique, IsArray, IsIn } from 'class-validator';
import { HOME_SECTION_KEYS, type HomeSectionKey } from './home-sections.js';

export class HiddenSectionsDto {
  @ApiProperty({ enum: HOME_SECTION_KEYS, isArray: true })
  hidden!: HomeSectionKey[];
}

export class HomeSectionDto {
  @ApiProperty({ enum: HOME_SECTION_KEYS }) key!: HomeSectionKey;
  @ApiProperty() label!: string;
  @ApiProperty() isVisible!: boolean;
}

export class AdminHomeSectionsDto {
  @ApiProperty({
    type: [HomeSectionDto],
    description: 'Every section that can be switched off, in page order.',
  })
  sections!: HomeSectionDto[];
}

export class UpdateHomeSectionsDto {
  @ApiProperty({
    enum: HOME_SECTION_KEYS,
    isArray: true,
    description: 'The sections to hide; all others are shown.',
  })
  @IsArray()
  @ArrayMaxSize(HOME_SECTION_KEYS.length)
  @ArrayUnique()
  @IsIn(HOME_SECTION_KEYS, { each: true })
  hidden!: HomeSectionKey[];
}
