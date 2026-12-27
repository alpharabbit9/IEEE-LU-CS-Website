import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsEmail,
  IsOptional,
  IsString,
  Length,
  Matches,
  MaxLength,
} from 'class-validator';
import { PublicFormDto } from '../../common/bot-check/bot-check.js';

const oneLine = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : value;
const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

const IDENTIFIER = /^[A-Za-z0-9-]{1,32}$/;

/** `/join` (APP-01). Everything but the IEEE number is required. */
export class CreateApplicationDto extends PublicFormDto {
  @ApiProperty({ minLength: 2, maxLength: 120 })
  @Transform(oneLine)
  @IsString()
  @Length(2, 120)
  name!: string;

  @ApiProperty({ format: 'email', maxLength: 254 })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsEmail()
  @MaxLength(254)
  email!: string;

  @ApiProperty({ example: '+880 1700-000000' })
  @Transform(oneLine)
  @IsString()
  @Matches(/^\+?(?:[ ()-]*\d){7,15}[ ()-]*$/, {
    message: 'phone must be a phone number of 7 to 15 digits',
  })
  @MaxLength(30)
  phone!: string;

  @ApiProperty({ example: '0182220012001' })
  @Transform(trim)
  @IsString()
  @Matches(IDENTIFIER, {
    message: 'studentId must be 1–32 letters, digits or hyphens',
  })
  studentId!: string;

  @ApiProperty({ example: 'CSE' })
  @Transform(oneLine)
  @IsString()
  @Length(1, 100)
  department!: string;

  @ApiProperty({ example: '62' })
  @Transform(oneLine)
  @IsString()
  @Length(1, 20)
  batch!: string;

  @ApiPropertyOptional({ type: String, nullable: true })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() || null : value,
  )
  @IsOptional()
  @Matches(IDENTIFIER, {
    message: 'ieeeMembershipNumber must be 1–32 letters, digits or hyphens',
  })
  ieeeMembershipNumber?: string | null;

  @ApiProperty({ minLength: 2, maxLength: 1000 })
  @Transform(trim)
  @IsString()
  @Length(2, 1000)
  interests!: string;

  @ApiProperty({ minLength: 20, maxLength: 3000 })
  @Transform(trim)
  @IsString()
  @Length(20, 3000)
  motivation!: string;
}
