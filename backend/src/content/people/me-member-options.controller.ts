import { Controller, Get, Query } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiProperty,
  ApiPropertyOptional,
  ApiTags,
} from '@nestjs/swagger';
import { IsOptional, IsString, MaxLength } from 'class-validator';
import { MemberCardsService } from '../../members/member-cards.service.js';

class ColleagueQueryDto {
  @ApiPropertyOptional({ maxLength: 100 })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  search: string = '';
}

class ColleagueDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty() fullName!: string;
  @ApiProperty({ type: String, nullable: true }) department!: string | null;
  @ApiProperty({
    type: String,
    nullable: true,
    description: 'Null when the member hides it.',
  })
  batch!: string | null;
  @ApiProperty({ type: String, nullable: true }) photoUrl!: string | null;
}

/** For a member naming their team or co-authors: nothing here that a public profile would not say. */
@ApiTags('me')
@ApiBearerAuth()
@Controller('me/member-options')
export class MeMemberOptionsController {
  constructor(private readonly cards: MemberCardsService) {}

  @Get()
  @ApiOperation({ summary: 'Up to ten members with a public profile, by name' })
  @ApiOkResponse({ type: [ColleagueDto] })
  options(@Query() { search }: ColleagueQueryDto): Promise<ColleagueDto[]> {
    return this.cards.publicOptions(search);
  }
}
