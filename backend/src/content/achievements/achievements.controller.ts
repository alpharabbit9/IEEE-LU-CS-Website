import { Controller, Get, Header, Query } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Public } from '../../auth/decorators/public.decorator.js';
import {
  AchievementCategoryDto,
  AchievementFiltersDto,
  AchievementsQueryDto,
  PublicAchievementListDto,
} from './dto/achievement.dto.js';
import { PublicAchievementsService } from './public-achievements.service.js';

/** Never cached: a member who hides an achievement must see it gone at once (PRIV-05). */
@ApiTags('achievements')
@Public()
@Controller('achievements')
export class AchievementsController {
  constructor(private readonly achievements: PublicAchievementsService) {}

  @Get()
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Published achievements, latest first (ACH-03)' })
  @ApiOkResponse({ type: PublicAchievementListDto })
  list(
    @Query() query: AchievementsQueryDto,
  ): Promise<PublicAchievementListDto> {
    return this.achievements.list(query);
  }

  @Get('filters')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'What the list can be filtered by' })
  @ApiOkResponse({ type: AchievementFiltersDto })
  filters(): Promise<AchievementFiltersDto> {
    return this.achievements.filters();
  }

  @Get('categories')
  @ApiOperation({ summary: 'Categories a new achievement can have (ACH-01)' })
  @ApiOkResponse({ type: [AchievementCategoryDto] })
  categories(): Promise<AchievementCategoryDto[]> {
    return this.achievements.categories();
  }
}
