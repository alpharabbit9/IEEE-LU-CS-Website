import { ApiProperty } from '@nestjs/swagger';

/**
 * One account as the Super Admin sees it (ADR 0008 §1). Admin-only: `email` is a private column
 * and appears in no public response (AGENTS.md §10). Built from explicit fields, never an entity.
 */
export class AdminAccountDto {
  @ApiProperty({ format: 'uuid', description: 'The member id.' })
  id!: string;

  @ApiProperty({ example: 'ada-lovelace' })
  slug!: string;

  @ApiProperty({ example: 'Ada Lovelace' })
  fullName!: string;

  @ApiProperty({ type: String, nullable: true, example: 'ada@example.com' })
  email!: string | null;

  @ApiProperty({
    example: 'ACTIVE',
    description: 'membership_statuses.code. Never used for authorization.',
  })
  membershipStatus!: string;

  @ApiProperty({
    type: [String],
    example: ['DEPARTMENT_ADMIN', 'MEMBER'],
    description: 'Every role the account holds, MEMBER included, sorted.',
  })
  roles!: string[];

  @ApiProperty({
    type: [String],
    example: ['GALLERY'],
    description:
      'Sections (content domain codes) a Department Admin manages. Empty for other roles.',
  })
  scopes!: string[];

  @ApiProperty({ format: 'date-time' })
  createdAt!: string;
}

export class AdminAccountListDto {
  @ApiProperty({ type: [AdminAccountDto] })
  items!: AdminAccountDto[];

  @ApiProperty({ example: 42, description: 'Matching accounts on all pages.' })
  total!: number;

  @ApiProperty({ example: 1 })
  page!: number;

  @ApiProperty({ example: 20 })
  pageSize!: number;
}
