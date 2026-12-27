import { ApiProperty } from '@nestjs/swagger';
import { MemberCertificateDto } from '../../certificates/dto/member-certificate.dto.js';
import { PublicAchievementDto } from '../../content/achievements/dto/achievement.dto.js';
import { PublicParticipationDto } from '../../events/participations/participation.dto.js';
import {
  PublicPositionDto,
  SlugNameDto,
} from '../../organization/positions/position-history.service.js';
import { MemberLinkDto } from './member-link.dto.js';

/**
 * What anyone may see (PRIV-01). A field the member keeps private is null, exactly like one that was
 * never filled in. Student ID, IEEE number, section and internal id have no place here.
 */
export class PublicMemberCardDto {
  @ApiProperty() slug!: string;
  @ApiProperty() fullName!: string;
  @ApiProperty({ type: String, nullable: true }) preferredName!: string | null;
  @ApiProperty({ type: String, nullable: true }) photoUrl!: string | null;
  @ApiProperty({ type: String, nullable: true }) department!: string | null;
  @ApiProperty({ type: String, nullable: true }) batch!: string | null;
  @ApiProperty({
    type: [PublicPositionDto],
    description:
      'In the directory those held now; elsewhere every one, latest first.',
  })
  positions!: PublicPositionDto[];
}

export class AlumniCardDto extends PublicMemberCardDto {
  @ApiProperty({ type: String, format: 'date', nullable: true })
  joiningDate!: string | null;
  @ApiProperty({ type: String, format: 'date', nullable: true })
  alumniSince!: string | null;
}

export class AlumniListDto {
  @ApiProperty({ type: [AlumniCardDto] }) items!: AlumniCardDto[];
  @ApiProperty({ type: String, nullable: true }) nextCursor!: string | null;
  @ApiProperty() total!: number;
}

export class AlumniFiltersDto {
  @ApiProperty({ type: [String], description: 'Latest first.' })
  sessions!: string[];
  @ApiProperty({ type: [SlugNameDto] }) positions!: SlugNameDto[];
}

export const JOURNEY_KINDS = [
  'POSITION',
  'PARTICIPATION',
  'ACHIEVEMENT',
  'CERTIFICATE',
] as const;

/** One step of a member’s journey, made from a record and never typed in (DATA-03). */
export class JourneyEntryDto {
  @ApiProperty({ enum: JOURNEY_KINDS })
  kind!: (typeof JOURNEY_KINDS)[number];
  @ApiProperty({ format: 'date' }) date!: string;
  @ApiProperty({
    type: String,
    format: 'date',
    nullable: true,
    description: 'Of a position that ended.',
  })
  endDate!: string | null;
  @ApiProperty({
    description: 'The position, event, achievement or certificate.',
  })
  title!: string;
  @ApiProperty({
    type: [String],
    description:
      'Team and session of a position, the roles at the event, the rank and occasion of an achievement, or what a certificate is for.',
  })
  details!: string[];
  @ApiProperty({ type: String, nullable: true }) eventSlug!: string | null;
}

export class PublicMemberDirectoryDto {
  @ApiProperty({ type: [PublicMemberCardDto] }) items!: PublicMemberCardDto[];
  @ApiProperty({
    type: String,
    nullable: true,
    description: 'Send as `cursor` for the next page; null on the last one.',
  })
  nextCursor!: string | null;
  @ApiProperty({ description: 'Members matching the search and filters.' })
  total!: number;
}

export class RosterFiltersDto {
  @ApiProperty({ type: [String] }) departments!: string[];
  @ApiProperty({ type: [String] }) batches!: string[];
}

export class MemberFiltersDto extends RosterFiltersDto {
  @ApiProperty({ type: [SlugNameDto] }) positions!: SlugNameDto[];
  @ApiProperty({ type: [SlugNameDto] }) teams!: SlugNameDto[];
}

export class PublicMemberDto extends PublicMemberCardDto {
  @ApiProperty({ type: String, nullable: true }) university!: string | null;
  @ApiProperty({ type: String, nullable: true }) bio!: string | null;
  @ApiProperty({
    type: String,
    nullable: true,
    description: 'Only when the member made it public (PRIV-02).',
  })
  email!: string | null;
  @ApiProperty({
    type: String,
    nullable: true,
    description: 'Only when the member made it public (PRIV-02).',
  })
  phone!: string | null;
  @ApiProperty({ type: [MemberLinkDto] }) links!: MemberLinkDto[];
  @ApiProperty({ enum: ['ACTIVE', 'ALUMNI'] }) membershipStatus!: string;
  @ApiProperty({ type: String, format: 'date', nullable: true })
  joiningDate!: string | null;
  @ApiProperty({ type: String, format: 'date', nullable: true })
  alumniSince!: string | null;
  @ApiProperty({ type: String, nullable: true })
  ieeeMembershipStatus!: string | null;
  @ApiProperty({ type: String, nullable: true })
  ieeeCsMembershipStatus!: string | null;
  @ApiProperty({ type: [PublicParticipationDto], description: 'Latest first.' })
  participations!: PublicParticipationDto[];
  @ApiProperty({
    type: [PublicAchievementDto],
    description: 'Latest first. Those the member hides are absent (PRIV-04).',
  })
  achievements!: PublicAchievementDto[];
  @ApiProperty({
    type: [MemberCertificateDto],
    description: 'Latest first. Revoked ones are absent (NC-14).',
  })
  certificates!: MemberCertificateDto[];
  @ApiProperty({ type: [JourneyEntryDto], description: 'Earliest first.' })
  journey!: JourneyEntryDto[];
}
