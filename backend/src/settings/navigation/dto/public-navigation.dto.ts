import { ApiProperty } from '@nestjs/swagger';
import { IsIn } from 'class-validator';
import { NavigationLocation } from '../../../generated/prisma/enums.js';

export const NAVIGATION_LOCATIONS = Object.values(NavigationLocation);

export class NavigationLocationQueryDto {
  @ApiProperty({ enum: NAVIGATION_LOCATIONS })
  @IsIn(NAVIGATION_LOCATIONS)
  location!: NavigationLocation;
}

export class PublicNavigationItemDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ example: 'Events' })
  label!: string;

  @ApiProperty({
    type: String,
    nullable: true,
    description: 'Null only for a top-level heading that groups its children.',
    example: '/events',
  })
  url!: string | null;

  @ApiProperty({
    type: () => [PublicNavigationItemDto],
    description: 'Second level. Always empty on a child.',
  })
  children!: PublicNavigationItemDto[];
}

export class PublicNavigationDto {
  @ApiProperty({ enum: NAVIGATION_LOCATIONS })
  location!: NavigationLocation;

  @ApiProperty({ type: [PublicNavigationItemDto] })
  items!: PublicNavigationItemDto[];
}
