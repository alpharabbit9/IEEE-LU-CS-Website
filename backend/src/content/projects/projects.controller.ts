import { Controller, Get, Header, Param, Query } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Public } from '../../auth/decorators/public.decorator.js';
import { ProjectsQueryDto } from './dto/project-input.dto.js';
import {
  ProjectCategoryDto,
  ProjectFiltersDto,
  PublicProjectListDto,
} from './dto/project.dto.js';
import { PublicProjectsService } from './public-projects.service.js';

/** Never cached: somebody who closes their profile must see link and photo gone at once (PRIV-05). */
@ApiTags('projects')
@Public()
@Controller()
export class ProjectsController {
  constructor(private readonly projects: PublicProjectsService) {}

  @Get('projects')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Published projects, latest first (INN-03)' })
  @ApiOkResponse({ type: PublicProjectListDto })
  list(@Query() query: ProjectsQueryDto): Promise<PublicProjectListDto> {
    return this.projects.list(query);
  }

  @Get('projects/filters')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'What the list can be filtered by' })
  @ApiOkResponse({ type: ProjectFiltersDto })
  filters(): Promise<ProjectFiltersDto> {
    return this.projects.filters();
  }

  @Get('projects/categories')
  @ApiOperation({ summary: 'Categories a new project can have (INN-01)' })
  @ApiOkResponse({ type: [ProjectCategoryDto] })
  categories(): Promise<ProjectCategoryDto[]> {
    return this.projects.categories();
  }

  @Get('members/:slug/projects')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Published projects one member worked on (MEM-11)' })
  @ApiOkResponse({ type: PublicProjectListDto })
  ofMember(
    @Param('slug') slug: string,
    @Query() query: ProjectsQueryDto,
  ): Promise<PublicProjectListDto> {
    return this.projects.list({ ...query, member: slug });
  }
}
