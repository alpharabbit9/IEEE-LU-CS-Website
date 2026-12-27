import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { ContactMessageStatus } from '../../generated/prisma/enums.js';

const STATUSES = Object.values(ContactMessageStatus);

export class ListContactMessagesQueryDto {
  @ApiPropertyOptional({
    enum: STATUSES,
    description: 'Left out: everything except spam.',
  })
  @IsOptional()
  @IsIn(STATUSES)
  status?: ContactMessageStatus;

  @ApiPropertyOptional({
    description: 'Part of the name, email address or subject.',
  })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @MaxLength(100)
  search?: string;

  @ApiPropertyOptional({ minimum: 1, default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page: number = 1;

  @ApiPropertyOptional({ minimum: 1, maximum: 100, default: 20 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  pageSize: number = 20;
}

export class ChangeContactMessageStatusDto {
  @ApiProperty({ enum: STATUSES })
  @IsIn(STATUSES)
  status!: ContactMessageStatus;
}

export class AdminContactMessageDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty()
  name!: string;

  @ApiProperty()
  email!: string;

  @ApiProperty()
  subject!: string;

  @ApiProperty()
  message!: string;

  @ApiProperty({ enum: STATUSES })
  status!: ContactMessageStatus;

  @ApiProperty({
    type: String,
    nullable: true,
    description: 'Name of the admin who last changed the status.',
  })
  handledBy!: string | null;

  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  handledAt!: string | null;

  @ApiProperty({ format: 'date-time' })
  createdAt!: string;
}

export class AdminContactMessageListDto {
  @ApiProperty({ type: [AdminContactMessageDto] })
  items!: AdminContactMessageDto[];

  @ApiProperty()
  total!: number;

  @ApiProperty()
  page!: number;

  @ApiProperty()
  pageSize!: number;
}
