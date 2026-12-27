import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseEnumPipe,
  ParseUUIDPipe,
  Patch,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiConflictResponse,
  ApiForbiddenResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import { RequirePermission } from '../access-control/decorators/require-permission.decorator.js';
import { POSITION_MANAGE_PERMISSION } from '../access-control/permission-codes.js';
import { CurrentPrincipal } from '../auth/decorators/current-principal.decorator.js';
import type { Principal } from '../auth/principal.js';
import { ErrorResponseDto } from '../common/errors/error-response.dto.js';
import { MemberCardsService } from '../members/member-cards.service.js';
import {
  ORGANIZATION_LISTS,
  type OrganizationList,
  OrganizationListsService,
} from './lists/organization-lists.service.js';
import {
  AdminPositionDto,
  EndedPositionsDto,
  EndPositionDto,
  MoveListItemDto,
  OrganizationDto,
  PositionListDto,
  PositionMemberOptionDto,
  PositionMemberQueryDto,
  PositionsQueryDto,
  SaveListItemDto,
  SavePositionDto,
  SaveSessionDto,
} from './organization.dto.js';
import { PositionsService } from './positions/positions.service.js';
import { SessionsService } from './sessions/sessions.service.js';

const ListName = () =>
  Param(
    'list',
    new ParseEnumPipe(
      Object.fromEntries(ORGANIZATION_LISTS.map((name) => [name, name])),
      { errorHttpStatusCode: HttpStatus.NOT_FOUND },
    ),
  );
const Conflict = (codes: string) =>
  ApiConflictResponse({ type: ErrorResponseDto, description: codes });
const OK = HttpStatus.OK;

/** Changes to the lists answer with all of them, because they are always shown together. */
@ApiTags('admin: committee')
@ApiBearerAuth()
@RequirePermission(POSITION_MANAGE_PERMISSION)
@ApiForbiddenResponse({
  type: ErrorResponseDto,
  description: 'INSUFFICIENT_PERMISSION.',
})
@Controller('admin/organization')
export class OrganizationController {
  constructor(
    private readonly lists: OrganizationListsService,
    private readonly sessions: SessionsService,
    private readonly positions: PositionsService,
    private readonly members: MemberCardsService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Sessions, teams and position titles' })
  @ApiOkResponse({ type: OrganizationDto })
  all(): Promise<OrganizationDto> {
    return this.lists.all();
  }

  @Get('member-options')
  @ApiOperation({ summary: 'Up to ten members whose name contains the text' })
  @ApiOkResponse({ type: [PositionMemberOptionDto] })
  memberOptions(
    @Query() { search }: PositionMemberQueryDto,
  ): Promise<PositionMemberOptionDto[]> {
    return this.members.options(search);
  }

  @Get('positions')
  @ApiOperation({ summary: 'Positions, latest session first' })
  @ApiOkResponse({ type: PositionListDto })
  listPositions(@Query() query: PositionsQueryDto): Promise<PositionListDto> {
    return this.positions.list(query);
  }

  @Post('positions')
  @ApiOperation({ summary: 'Give a member a position (MEM-15, MEM-17)' })
  @ApiOkResponse({ type: AdminPositionDto })
  @Conflict('POSITION_EXISTS.')
  assign(
    @CurrentPrincipal() principal: Principal,
    @Body() dto: SavePositionDto,
  ): Promise<AdminPositionDto> {
    return this.positions.save(principal, null, dto);
  }

  @Put('positions/:id')
  @ApiOperation({ summary: 'Correct a position, open or ended' })
  @ApiOkResponse({ type: AdminPositionDto })
  @Conflict('POSITION_EXISTS.')
  correct(
    @CurrentPrincipal() principal: Principal,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: SavePositionDto,
  ): Promise<AdminPositionDto> {
    return this.positions.save(principal, id, dto);
  }

  @Post('positions/:id/end')
  @HttpCode(OK)
  @ApiOperation({ summary: 'End a position; the record stays (MEM-18)' })
  @ApiOkResponse({ type: AdminPositionDto })
  end(
    @CurrentPrincipal() principal: Principal,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() { endDate }: EndPositionDto,
  ): Promise<AdminPositionDto> {
    return this.positions.end(principal, id, endDate);
  }

  @Post('sessions')
  @HttpCode(OK)
  @ApiOperation({ summary: 'Add a session' })
  @ApiOkResponse({ type: OrganizationDto })
  @Conflict('ORGANIZATION_ITEM_EXISTS.')
  async createSession(
    @CurrentPrincipal() principal: Principal,
    @Body() dto: SaveSessionDto,
  ): Promise<OrganizationDto> {
    await this.sessions.create(principal, dto);
    return this.lists.all();
  }

  @Put('sessions/:id')
  @ApiOperation({ summary: 'Correct the dates of a session' })
  @ApiOkResponse({ type: OrganizationDto })
  @Conflict('ORGANIZATION_ITEM_EXISTS.')
  async updateSession(
    @CurrentPrincipal() principal: Principal,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: SaveSessionDto,
  ): Promise<OrganizationDto> {
    await this.sessions.update(principal, id, dto);
    return this.lists.all();
  }

  @Post('sessions/:id/current')
  @HttpCode(OK)
  @ApiOperation({ summary: 'Make this the running session' })
  @ApiOkResponse({ type: OrganizationDto })
  async makeCurrent(
    @CurrentPrincipal() principal: Principal,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<OrganizationDto> {
    await this.sessions.makeCurrent(principal, id);
    return this.lists.all();
  }

  @Post('sessions/:id/end-positions')
  @HttpCode(OK)
  @ApiOperation({ summary: 'End every open position of a session at once' })
  @ApiOkResponse({ type: EndedPositionsDto })
  async endSession(
    @CurrentPrincipal() principal: Principal,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() { endDate }: EndPositionDto,
  ): Promise<EndedPositionsDto> {
    return { ended: await this.positions.endSession(principal, id, endDate) };
  }

  @Delete('sessions/:id')
  @ApiOperation({ summary: 'Delete a session without positions' })
  @ApiOkResponse({ type: OrganizationDto })
  @Conflict('ORGANIZATION_ITEM_IN_USE.')
  async removeSession(
    @CurrentPrincipal() principal: Principal,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<OrganizationDto> {
    await this.sessions.remove(principal, id);
    return this.lists.all();
  }

  @Post(':list')
  @HttpCode(OK)
  @ApiParam({ name: 'list', enum: ORGANIZATION_LISTS })
  @ApiOperation({ summary: 'Add a team or position title at the end' })
  @ApiOkResponse({ type: OrganizationDto })
  @Conflict('ORGANIZATION_ITEM_EXISTS.')
  async create(
    @CurrentPrincipal() principal: Principal,
    @ListName() list: OrganizationList,
    @Body() dto: SaveListItemDto,
  ): Promise<OrganizationDto> {
    await this.lists.create(principal, list, dto);
    return this.lists.all();
  }

  @Patch(':list/:id')
  @ApiParam({ name: 'list', enum: ORGANIZATION_LISTS })
  @ApiOperation({ summary: 'Rename, describe, retire or bring back' })
  @ApiOkResponse({ type: OrganizationDto })
  @Conflict('ORGANIZATION_ITEM_EXISTS.')
  async update(
    @CurrentPrincipal() principal: Principal,
    @ListName() list: OrganizationList,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: SaveListItemDto,
  ): Promise<OrganizationDto> {
    await this.lists.update(principal, list, id, dto);
    return this.lists.all();
  }

  @Post(':list/:id/move')
  @HttpCode(OK)
  @ApiParam({ name: 'list', enum: ORGANIZATION_LISTS })
  @ApiOperation({ summary: 'Move one place' })
  @ApiOkResponse({ type: OrganizationDto })
  async move(
    @CurrentPrincipal() principal: Principal,
    @ListName() list: OrganizationList,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() { direction }: MoveListItemDto,
  ): Promise<OrganizationDto> {
    await this.lists.move(principal, list, id, direction);
    return this.lists.all();
  }

  @Delete(':list/:id')
  @ApiParam({ name: 'list', enum: ORGANIZATION_LISTS })
  @ApiOperation({ summary: 'Delete one that no position refers to' })
  @ApiOkResponse({ type: OrganizationDto })
  @Conflict('ORGANIZATION_ITEM_IN_USE.')
  async remove(
    @CurrentPrincipal() principal: Principal,
    @ListName() list: OrganizationList,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<OrganizationDto> {
    await this.lists.remove(principal, list, id);
    return this.lists.all();
  }
}
