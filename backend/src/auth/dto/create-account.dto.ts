import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEmail, IsString, Length, Matches, MaxLength } from 'class-validator';

const trim = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.trim() : value;

const IDENTIFIER = /^[A-Za-z0-9-]{1,32}$/;

/**
 * Member sign-up (ADR 0006 §4). Only `fullName` and `ieeeId` are checked against the roster; the
 * rest is stored on the member. Every field is required. The password is never trimmed, stored,
 * logged or echoed back.
 */
export class CreateAccountDto {
  @ApiProperty({
    example: 'Jane Doe',
    description:
      'Full name as it appears on the club roster. Case, dots and extra spaces are ignored.',
  })
  @Transform(trim)
  @IsString()
  @Length(2, 120)
  fullName!: string;

  @ApiProperty({
    example: 'lm00000',
    description: 'IEEE ID given by the club. Case-insensitive.',
  })
  @Transform(trim)
  @IsString()
  @Matches(IDENTIFIER, {
    message: 'ieeeId must be 1–32 letters, digits or hyphens',
  })
  ieeeId!: string;

  @ApiProperty({ example: 'jane.doe@example.com' })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsEmail()
  @MaxLength(254)
  email!: string;

  @ApiProperty({ minLength: 8, maxLength: 72, writeOnly: true })
  @IsString()
  @Length(8, 72)
  password!: string;

  @ApiProperty({ example: '0182220012001' })
  @Transform(trim)
  @IsString()
  @Matches(IDENTIFIER, {
    message: 'studentId must be 1–32 letters, digits or hyphens',
  })
  studentId!: string;

  @ApiProperty({ example: 'CSE' })
  @Transform(trim)
  @IsString()
  @Length(1, 100)
  department!: string;

  @ApiProperty({ example: '62' })
  @Transform(trim)
  @IsString()
  @Length(1, 20)
  batch!: string;

  @ApiProperty({ example: 'B' })
  @Transform(trim)
  @IsString()
  @Length(1, 20)
  section!: string;
}
