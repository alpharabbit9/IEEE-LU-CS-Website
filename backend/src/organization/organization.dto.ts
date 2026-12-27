import { applyDecorators } from '@nestjs/common';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsBoolean,
  IsIn,
  IsInt,
  IsISO8601,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  Matches,
  Max,
  Min,
} from 'class-validator';
import { PageQueryDto } from '../common/http/page-query.dto.js';
import {
  OptionalDate,
  OptionalText,
} from '../common/validation/optional-fields.js';

const nullable = { type: String, nullable: true } as const;

const Name = () =>
  applyDecorators(
    ApiProperty({ minLength: 2, maxLength: 60 }),
    Transform(({ value }: { value: unknown }) =>
      typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : value,
    ),
    IsString(),
    Length(2, 60),
  );

const RequiredDate = (description: string) =>
  applyDecorators(
    ApiProperty({ format: 'date', description }),
    Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'Choose a date.' }),
    IsISO8601({ strict: true }, { message: 'This date does not exist.' }),
  );

export class SaveSessionDto {
  @RequiredDate('First day. The name follows from the years of both dates.')
  startDate!: string;

  @RequiredDate('Last day.')
  endDate!: string;
}

/** A team or a position title. Fields that the list does not have are refused. */
export class SaveListItemDto {
  @Name()
  name!: string;

  @OptionalText(300, 'Teams only.')
  description?: string | null;

  @ApiPropertyOptional({
    minimum: 1,
    maximum: 9,
    description: 'Titles only: the row on the committee page.',
  })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(9)
  level?: number;

  @ApiPropertyOptional({
    default: true,
    description: 'A retired entry stays in history and leaves the choices.',
  })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class MoveListItemDto {
  @ApiProperty({ enum: ['up', 'down'] })
  @IsIn(['up', 'down'])
  direction!: 'up' | 'down';
}

export class SavePositionDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID('all', { message: 'Choose a member.' })
  memberId!: string;

  @ApiProperty({ format: 'uuid' })
  @IsUUID('all', { message: 'Choose a position.' })
  titleId!: string;

  @ApiPropertyOptional({ ...nullable, format: 'uuid' })
  @IsOptional()
  @IsUUID('all', { message: 'Choose a team, or none.' })
  teamId?: string | null;

  @ApiProperty({ format: 'uuid' })
  @IsUUID('all', { message: 'Choose a session.' })
  sessionId!: string;

  @RequiredDate('First day in the position.')
  startDate!: string;

  @OptionalDate('Last day; none while they hold it.')
  endDate?: string | null;

  @OptionalText(500, 'Shown on the profile.')
  description?: string | null;

  @OptionalText(2000, 'Shown on the profile.')
  responsibilities?: string | null;
}

export class EndPositionDto {
  @RequiredDate('Last day in the position.')
  endDate!: string;
}

export class PositionsQueryDto extends PageQueryDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  sessionId?: string;

  @ApiPropertyOptional({ format: 'uuid', description: 'One member’s history.' })
  @IsOptional()
  @IsUUID()
  memberId?: string;

  @ApiPropertyOptional({ enum: ['open', 'ended'] })
  @IsOptional()
  @IsIn(['open', 'ended'])
  state?: 'open' | 'ended';
}

export class SessionDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty({ example: '2026-2027', description: 'Also its address.' })
  name!: string;
  @ApiProperty({ format: 'date' }) startDate!: string;
  @ApiProperty({ format: 'date' }) endDate!: string;
  @ApiProperty() isCurrent!: boolean;
  @ApiProperty() positionCount!: number;
  @ApiProperty({ description: 'Positions that have not ended.' })
  openCount!: number;
}

export class TeamDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty() slug!: string;
  @ApiProperty() name!: string;
  @ApiProperty(nullable) description!: string | null;
  @ApiProperty() isActive!: boolean;
  @ApiProperty() positionCount!: number;
}

export class PositionTitleDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty() slug!: string;
  @ApiProperty() name!: string;
  @ApiProperty() level!: number;
  @ApiProperty() isActive!: boolean;
  @ApiProperty() positionCount!: number;
}

export class OrganizationDto {
  @ApiProperty({ type: [SessionDto], description: 'Latest first.' })
  sessions!: SessionDto[];
  @ApiProperty({ type: [TeamDto], description: 'In order.' })
  teams!: TeamDto[];
  @ApiProperty({ type: [PositionTitleDto], description: 'In order.' })
  titles!: PositionTitleDto[];
}

export class NamedRefDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty() name!: string;
}

export class AdminPositionDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty({ type: NamedRefDto }) member!: NamedRefDto;
  @ApiProperty({ type: NamedRefDto }) title!: NamedRefDto;
  @ApiProperty({ type: NamedRefDto, nullable: true }) team!: NamedRefDto | null;
  @ApiProperty({ type: NamedRefDto }) session!: NamedRefDto;
  @ApiProperty({ format: 'date' }) startDate!: string;
  @ApiProperty({ ...nullable, format: 'date' }) endDate!: string | null;
  @ApiProperty(nullable) description!: string | null;
  @ApiProperty(nullable) responsibilities!: string | null;
}

export class PositionListDto {
  @ApiProperty({ type: [AdminPositionDto] }) items!: AdminPositionDto[];
  @ApiProperty() total!: number;
  @ApiProperty() page!: number;
  @ApiProperty() pageSize!: number;
}

export class EndedPositionsDto {
  @ApiProperty() ended!: number;
}

export class PositionMemberOptionDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty() fullName!: string;
  @ApiProperty(nullable) department!: string | null;
  @ApiProperty(nullable) batch!: string | null;
  @ApiProperty(nullable) photoUrl!: string | null;
}

export class PositionMemberQueryDto {
  @ApiProperty({ maxLength: 100 })
  @Type(() => String)
  @IsString()
  @Length(0, 100)
  search: string = '';
}
