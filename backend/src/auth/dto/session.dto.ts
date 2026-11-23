import { ApiProperty } from '@nestjs/swagger';
import type { Principal } from '../principal.js';

/**
 * The caller's own member basics. Built by explicit field selection: the private columns
 * (`email`, `phone`, `student_id`, `ieee_id`, admin notes) are not part of this shape at all
 * (AGENTS.md §10, ADR 0004).
 */
export class SessionMemberDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ example: 'ada-lovelace', description: 'Immutable (IA-01).' })
  slug!: string;

  @ApiProperty({ example: 'Ada Lovelace' })
  fullName!: string;

  @ApiProperty({ type: String, nullable: true, example: 'Ada' })
  preferredName!: string | null;

  @ApiProperty({ type: String, nullable: true })
  photoUrl!: string | null;

  @ApiProperty({
    example: 'ACTIVE',
    description:
      'membership_statuses.code. Never used for authorization (schema.md §2.3).',
  })
  membershipStatus!: string;
}

/** What the signed-in caller is and may do. Everything here is resolved from the database. */
export class SessionDto {
  @ApiProperty({ type: SessionMemberDto })
  member!: SessionMemberDto;

  @ApiProperty({ type: [String], example: ['MEMBER'] })
  roles!: string[];

  @ApiProperty({
    type: [String],
    example: ['event.publish'],
    description:
      'Granular resource.action codes. The UI uses these for shaping only (ROLE-01).',
  })
  permissions!: string[];

  @ApiProperty({
    type: [String],
    example: ['EVENTS'],
    description:
      'Content domains a Department Admin may administer (ROLE-02). Empty for other roles.',
  })
  scopes!: string[];

  static fromPrincipal(principal: Principal): SessionDto {
    return {
      member: {
        id: principal.memberId,
        slug: principal.slug,
        fullName: principal.fullName,
        preferredName: principal.preferredName,
        photoUrl: principal.photoUrl,
        membershipStatus: principal.membershipStatus,
      },
      roles: [...principal.roles],
      permissions: [...principal.permissions],
      scopes: [...principal.scopes],
    };
  }
}
