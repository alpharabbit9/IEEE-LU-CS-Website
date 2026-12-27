import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEmail, IsString, MaxLength, MinLength } from 'class-validator';
import { PublicFormDto } from '../../common/bot-check/bot-check.js';

const oneLine = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : value;
const trimmed = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

export class CreateContactMessageDto extends PublicFormDto {
  @ApiProperty({ minLength: 2, maxLength: 100 })
  @Transform(oneLine)
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  name!: string;

  @ApiProperty({ format: 'email', maxLength: 254 })
  @Transform(trimmed)
  @IsEmail()
  @MaxLength(254)
  email!: string;

  @ApiProperty({ minLength: 3, maxLength: 150 })
  @Transform(oneLine)
  @IsString()
  @MinLength(3)
  @MaxLength(150)
  subject!: string;

  @ApiProperty({ minLength: 10, maxLength: 5000 })
  @Transform(trimmed)
  @IsString()
  @MinLength(10)
  @MaxLength(5000)
  message!: string;
}
