import {
  Body,
  Controller,
  Get,
  Header,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { RequirePermission } from '../../access-control/decorators/require-permission.decorator.js';
import {
  ACHIEVEMENT_PUBLISH_PERMISSION,
  SUBMISSION_REVIEW_PERMISSION,
} from '../../access-control/permission-codes.js';
import { CurrentPrincipal } from '../../auth/decorators/current-principal.decorator.js';
import type { Principal } from '../../auth/principal.js';
import { ErrorResponseDto } from '../../common/errors/error-response.dto.js';
import {
  MemberCardsService,
  type MemberOption,
} from '../../members/member-cards.service.js';
import { ProjectOptionDto } from '../projects/dto/project.dto.js';
import { AdminAchievementsService } from './admin-achievements.service.js';
import {
  AchievementInputDto,
  OfficialAchievementDto,
} from './dto/achievement-input.dto.js';
import { AchievementRecordDto, ProofLinkDto } from './dto/achievement.dto.js';

@ApiTags('admin: achievements')
@ApiBearerAuth()
@ApiResponse({
  status: HttpStatus.FORBIDDEN,
  type: ErrorResponseDto,
  description: 'INSUFFICIENT_PERMISSION or RESOURCE_OUTSIDE_ADMIN_SCOPE.',
})
@Controller('admin/achievements')
export class AdminAchievementsController {
  constructor(
    private readonly achievements: AdminAchievementsService,
    private readonly members: MemberCardsService,
  ) {}

  @Get('member-options')
  @RequirePermission(ACHIEVEMENT_PUBLISH_PERMISSION)
  @ApiOperation({ summary: 'Find a member to record an achievement for' })
  options(@Query('search') search?: string): Promise<MemberOption[]> {
    return this.members.options(typeof search === 'string' ? search : '');
  }

  @Get('project-options')
  @RequirePermission(SUBMISSION_REVIEW_PERMISSION)
  @ApiOperation({ summary: 'Published projects a member worked on (ACH-02)' })
  @ApiOkResponse({ type: [ProjectOptionDto] })
  projectOptions(
    @CurrentPrincipal() principal: Principal,
    @Query('memberId', ParseUUIDPipe) memberId: string,
  ): Promise<ProjectOptionDto[]> {
    return this.achievements.projectOptions(principal, memberId);
  }

  @Post()
  @RequirePermission(ACHIEVEMENT_PUBLISH_PERMISSION)
  @ApiOperation({ summary: 'Record an official achievement; public at once' })
  @ApiCreatedResponse({ type: AchievementRecordDto })
  create(
    @CurrentPrincipal() principal: Principal,
    @Body() dto: OfficialAchievementDto,
  ): Promise<AchievementRecordDto> {
    return this.achievements.createOfficial(principal, dto);
  }

  @Get(':id')
  @RequirePermission(SUBMISSION_REVIEW_PERMISSION)
  @ApiOperation({ summary: 'An achievement as its reviewer sees it' })
  @ApiOkResponse({ type: AchievementRecordDto })
  get(
    @CurrentPrincipal() principal: Principal,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<AchievementRecordDto> {
    return this.achievements.get(principal, id);
  }

  @Put(':id')
  @RequirePermission(SUBMISSION_REVIEW_PERMISSION)
  @ApiOperation({ summary: 'Edit before or after publishing; logged (SUB-05)' })
  @ApiOkResponse({ type: AchievementRecordDto })
  @ApiResponse({
    status: HttpStatus.UNPROCESSABLE_ENTITY,
    type: ErrorResponseDto,
    description: 'SUBMISSION_LOCKED: it is with its author, or closed.',
  })
  update(
    @CurrentPrincipal() principal: Principal,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: AchievementInputDto,
  ): Promise<AchievementRecordDto> {
    return this.achievements.update(principal, id, dto);
  }

  @Get(':id/proof')
  @Header('Cache-Control', 'no-store')
  @RequirePermission(SUBMISSION_REVIEW_PERMISSION)
  @ApiOperation({ summary: 'A short-lived link to the proof file (ACH-04)' })
  @ApiOkResponse({ type: ProofLinkDto })
  proof(
    @CurrentPrincipal() principal: Principal,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<ProofLinkDto> {
    return this.achievements.proofLink(principal, id);
  }
}
