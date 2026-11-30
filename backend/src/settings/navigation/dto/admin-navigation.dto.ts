import { ApiProperty } from '@nestjs/swagger';
import type { NavigationLocation } from '../../../generated/prisma/enums.js';
import { NAVIGATION_LOCATIONS } from './public-navigation.dto.js';

/** Every item, hidden ones included, as the Super Admin edits them. */
export class AdminNavigationItemDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ enum: NAVIGATION_LOCATIONS })
  location!: NavigationLocation;

  @ApiProperty()
  label!: string;

  @ApiProperty({ type: String, nullable: true })
  url!: string | null;

  @ApiProperty()
  displayOrder!: number;

  @ApiProperty()
  isVisible!: boolean;

  @ApiProperty({ type: String, nullable: true })
  requiredPermission!: string | null;

  @ApiProperty({ format: 'date-time' })
  updatedAt!: string;

  @ApiProperty({
    type: () => [AdminNavigationItemDto],
    description: 'Second level. Always empty on a child.',
  })
  children!: AdminNavigationItemDto[];
}

export class AdminNavigationDto {
  @ApiProperty({ enum: NAVIGATION_LOCATIONS })
  location!: NavigationLocation;

  @ApiProperty({ type: [AdminNavigationItemDto] })
  items!: AdminNavigationItemDto[];
}
