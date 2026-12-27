import {
  Controller,
  Get,
  Header,
  HttpStatus,
  Param,
  Query,
} from '@nestjs/common';
import {
  ApiOkResponse,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { Public } from '../../auth/decorators/public.decorator.js';
import { ErrorResponseDto } from '../../common/errors/error-response.dto.js';
import {
  AlumniFiltersDto,
  AlumniListDto,
  MemberFiltersDto,
  PublicMemberDirectoryDto,
  PublicMemberDto,
} from '../dto/public-member.dto.js';
import { AlumniQueryDto, DirectoryQueryDto } from './directory-query.dto.js';
import { MemberDirectoryService } from './directory.service.js';

/** No shared caching: what a member hides must be gone at once (PRIV-05). */
const NO_STORE = 'no-store';

@ApiTags('members')
@Public()
@Controller('members')
export class PublicMembersController {
  constructor(private readonly directory: MemberDirectoryService) {}

  @Get()
  @Header('Cache-Control', NO_STORE)
  @ApiOperation({ summary: 'Active members by name (MEM-01, MEM-02)' })
  @ApiOkResponse({ type: PublicMemberDirectoryDto })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    type: ErrorResponseDto,
    description: 'VALIDATION_ERROR.',
  })
  list(@Query() query: DirectoryQueryDto): Promise<PublicMemberDirectoryDto> {
    return this.directory.list(query);
  }

  @Get('directory/filters')
  @Header('Cache-Control', NO_STORE)
  @ApiOperation({ summary: 'What the directory can be filtered by' })
  @ApiOkResponse({ type: MemberFiltersDto })
  filters(): Promise<MemberFiltersDto> {
    return this.directory.filters();
  }

  @Get(':slug')
  @Header('Cache-Control', NO_STORE)
  @ApiOperation({ summary: 'A member’s public profile (MEM-04..06)' })
  @ApiOkResponse({ type: PublicMemberDto })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    type: ErrorResponseDto,
    description: 'NOT_FOUND — unknown, inactive or removed.',
  })
  profile(@Param('slug') slug: string): Promise<PublicMemberDto> {
    return this.directory.profile(slug);
  }
}

@ApiTags('alumni')
@Public()
@Controller('alumni')
export class AlumniController {
  constructor(private readonly directory: MemberDirectoryService) {}

  @Get()
  @Header('Cache-Control', NO_STORE)
  @ApiOperation({
    summary: 'Alumni by name, with what they served as (ALU-04)',
  })
  @ApiOkResponse({ type: AlumniListDto })
  list(@Query() query: AlumniQueryDto): Promise<AlumniListDto> {
    return this.directory.alumni(query);
  }

  @Get('filters')
  @Header('Cache-Control', NO_STORE)
  @ApiOperation({ summary: 'Sessions and positions of alumni (ALU-05)' })
  @ApiOkResponse({ type: AlumniFiltersDto })
  filters(): Promise<AlumniFiltersDto> {
    return this.directory.alumniFilters();
  }
}
