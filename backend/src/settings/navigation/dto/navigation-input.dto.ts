import { applyDecorators } from '@nestjs/common';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsBoolean,
  IsIn,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  Matches,
  ValidateIf,
  ValidateBy,
} from 'class-validator';
import type { NavigationLocation } from '../../../generated/prisma/enums.js';
import { isNavigationUrl } from '../navigation-url.js';
import { NAVIGATION_LOCATIONS } from './public-navigation.dto.js';

const PERMISSION_CODE = /^[a-z][a-z_]*(\.[a-z][a-z_]*)+$/;

const trimmed = () =>
  Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().replace(/\s+/g, ' ') : value,
  );

const Label = () => applyDecorators(trimmed(), IsString(), Length(1, 80));

const NavigationUrl = () =>
  applyDecorators(
    Transform(({ value }: { value: unknown }) =>
      typeof value === 'string' ? value.trim() : value,
    ),
    ValidateBy({
      name: 'isNavigationUrl',
      validator: {
        validate: (value: unknown) => isNavigationUrl(value),
        defaultMessage: () =>
          'url must be a same-site path starting with / or a full https:// link',
      },
    }),
  );

const PermissionCode = () =>
  applyDecorators(
    IsString(),
    Matches(PERMISSION_CODE, {
      message:
        'requiredPermission must be a permission code such as event.publish',
    }),
    Length(3, 100),
  );

const URL_DESCRIPTION =
  'A same-site path (/events) or a full https:// link. Null only for a top-level heading.';

export class CreateNavigationItemDto {
  @ApiProperty({ enum: NAVIGATION_LOCATIONS })
  @IsIn(NAVIGATION_LOCATIONS)
  location!: NavigationLocation;

  @ApiProperty({ example: 'Events' })
  @Label()
  label!: string;

  @ApiPropertyOptional({
    type: String,
    nullable: true,
    description: URL_DESCRIPTION,
  })
  @IsOptional()
  @NavigationUrl()
  url?: string | null;

  @ApiPropertyOptional({
    type: String,
    format: 'uuid',
    nullable: true,
    description:
      'A top-level item of the same location. Omit for a top-level item.',
  })
  @IsOptional()
  @IsUUID()
  parentId?: string | null;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  isVisible?: boolean;

  @ApiPropertyOptional({
    type: String,
    nullable: true,
    description: 'Only callers holding this permission see the item (ADM-04).',
  })
  @IsOptional()
  @PermissionCode()
  requiredPermission?: string | null;
}

/** Only the fields sent change. `null` clears `url`, `parentId` (to top level) or the permission. */
export class UpdateNavigationItemDto {
  @ApiPropertyOptional({ example: 'Events' })
  @ValidateIf((dto: UpdateNavigationItemDto) => dto.label !== undefined)
  @Label()
  label?: string;

  @ApiPropertyOptional({
    type: String,
    nullable: true,
    description: URL_DESCRIPTION,
  })
  @IsOptional()
  @NavigationUrl()
  url?: string | null;

  @ApiPropertyOptional({
    type: String,
    format: 'uuid',
    nullable: true,
    description:
      'Move under this top-level item; null moves the item to the top level.',
  })
  @IsOptional()
  @IsUUID()
  parentId?: string | null;

  @ApiPropertyOptional({
    description: 'false hides the item and its children.',
  })
  @ValidateIf((dto: UpdateNavigationItemDto) => dto.isVisible !== undefined)
  @IsBoolean()
  isVisible?: boolean;

  @ApiPropertyOptional({ type: String, nullable: true })
  @IsOptional()
  @PermissionCode()
  requiredPermission?: string | null;
}

/** The complete new order of one sibling group. */
export class ReorderNavigationDto {
  @ApiProperty({ enum: NAVIGATION_LOCATIONS })
  @IsIn(NAVIGATION_LOCATIONS)
  location!: NavigationLocation;

  @ApiPropertyOptional({
    type: String,
    format: 'uuid',
    nullable: true,
    description:
      'The parent whose children are reordered; omit or null for the top level.',
  })
  @IsOptional()
  @IsUUID()
  parentId?: string | null;

  @ApiProperty({
    type: [String],
    description: 'Every item of the group, exactly once, in the new order.',
  })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(100)
  @ArrayUnique()
  @IsUUID('all', { each: true })
  orderedIds!: string[];
}

export class NavigationItemParamsDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  id!: string;
}
