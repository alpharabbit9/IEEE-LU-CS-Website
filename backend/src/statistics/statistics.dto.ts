import { ApiProperty } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayUnique,
  IsArray,
  IsIn,
  IsString,
  MaxLength,
  MinLength,
  ValidateNested,
} from 'class-validator';
import {
  MAX_LABEL_LENGTH,
  STATISTIC_KEYS,
  type StatisticKey,
} from './statistics-config.js';

export class StatisticDto {
  @ApiProperty({ enum: STATISTIC_KEYS }) key!: StatisticKey;
  @ApiProperty() label!: string;
  @ApiProperty() value!: number;
}

export class PublicStatisticsDto {
  @ApiProperty({
    type: [StatisticDto],
    description: 'In the order they are shown. Empty: the section is hidden.',
  })
  items!: StatisticDto[];
}

export class AdminStatisticsDto {
  @ApiProperty({ type: [StatisticDto], description: 'Shown, in this order.' })
  shown!: StatisticDto[];
  @ApiProperty({ type: [StatisticDto], description: 'Not shown.' })
  hidden!: StatisticDto[];
}

export class StatisticChoiceDto {
  @ApiProperty({ enum: STATISTIC_KEYS })
  @IsIn(STATISTIC_KEYS)
  key!: StatisticKey;

  @ApiProperty({ minLength: 1, maxLength: MAX_LABEL_LENGTH })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @MinLength(1, { message: 'Enter a label.' })
  @MaxLength(MAX_LABEL_LENGTH)
  label!: string;
}

export class UpdateStatisticsDto {
  @ApiProperty({
    type: [StatisticChoiceDto],
    description: 'What to show, in order. Each number at most once.',
  })
  @IsArray()
  @ArrayMaxSize(STATISTIC_KEYS.length)
  @ArrayUnique((one: StatisticChoiceDto) => one?.key)
  @ValidateNested({ each: true })
  @Type(() => StatisticChoiceDto)
  items!: StatisticChoiceDto[];
}
