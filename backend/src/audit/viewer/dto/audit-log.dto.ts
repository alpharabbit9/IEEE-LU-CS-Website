import { ApiProperty } from '@nestjs/swagger';

export const AUDIT_ACTOR_KINDS = ['MEMBER', 'SYSTEM', 'UNKNOWN'] as const;
export type AuditActorKind = (typeof AUDIT_ACTOR_KINDS)[number];

/** Who acted, by name only: no auth user id reaches the browser (ADM-01). */
export class AuditActorDto {
  @ApiProperty({ enum: AUDIT_ACTOR_KINDS })
  kind!: AuditActorKind;

  @ApiProperty({
    example: 'Rifat Ahmed',
    description:
      'The member’s name, a label for a system operation, or "Unknown account".',
  })
  name!: string;
}

/** The person the change was about, when the record is a member or one of their roles/sections. */
export class AuditSubjectDto {
  @ApiProperty({ example: 'Ada Lovelace' })
  name!: string;
}

export class AuditChangeDto {
  @ApiProperty({ example: 'role', description: 'The changed field.' })
  field!: string;

  @ApiProperty({ type: String, nullable: true, example: null })
  before!: string | null;

  @ApiProperty({ type: String, nullable: true, example: 'SUPER_ADMIN' })
  after!: string | null;

  @ApiProperty({
    description:
      'The field changed but holds private data or an internal link, so no value is shown.',
  })
  redacted!: boolean;
}

/**
 * One audit entry, ready to read (plan.md Phase 07). Built from explicit fields: the raw payloads,
 * entity id, IP address and user agent are never returned.
 */
export class AuditLogDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ format: 'date-time' })
  createdAt!: string;

  @ApiProperty({ example: 'ROLE_ASSIGN' })
  action!: string;

  @ApiProperty({ example: 'user_role' })
  entityType!: string;

  @ApiProperty({ type: AuditActorDto })
  actor!: AuditActorDto;

  @ApiProperty({ type: AuditSubjectDto, nullable: true })
  subject!: AuditSubjectDto | null;

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'admin-invite',
    description: 'The flow that made the change, when it recorded one.',
  })
  via!: string | null;

  @ApiProperty({ type: [AuditChangeDto] })
  changes!: AuditChangeDto[];
}

export class AuditLogListDto {
  @ApiProperty({ type: [AuditLogDto] })
  items!: AuditLogDto[];

  @ApiProperty({ example: 42, description: 'Matching entries on all pages.' })
  total!: number;

  @ApiProperty({ example: 1 })
  page!: number;

  @ApiProperty({ example: 20 })
  pageSize!: number;
}
