import { ApiProperty } from '@nestjs/swagger';
import type { PartnerType } from '../../generated/prisma/enums.js';
import { PARTNER_TYPES } from '../../archive/partners/partner-groups.js';
import {
  AdminRegistrationDto,
  PublicRegistrationDto,
} from '../registrations/registration.dto.js';
import {
  ParticipationRoleDto,
  PublicParticipantDto,
} from '../participations/participation.dto.js';
import { EVENT_STATUSES, type EventStatus } from '../event-status.js';

const nullable = { type: String, nullable: true } as const;

export class EventCategoryRefDto {
  @ApiProperty() slug!: string;
  @ApiProperty() name!: string;
}

/** An event in a list (EVT-04). */
export class PublicEventCardDto {
  @ApiProperty() slug!: string;
  @ApiProperty() title!: string;
  @ApiProperty(nullable) summary!: string | null;
  @ApiProperty({ type: EventCategoryRefDto }) category!: EventCategoryRefDto;
  @ApiProperty(nullable) bannerUrl!: string | null;
  @ApiProperty({ format: 'date-time' }) startAt!: string;
  @ApiProperty({ format: 'date-time' }) endAt!: string;
  @ApiProperty(nullable) venue!: string | null;
  @ApiProperty() isOnline!: boolean;
  @ApiProperty({ enum: EVENT_STATUSES }) status!: EventStatus;
}

export class PublicEventListDto {
  @ApiProperty({ type: [PublicEventCardDto] }) items!: PublicEventCardDto[];
  @ApiProperty(nullable) nextCursor!: string | null;
  @ApiProperty() total!: number;
}

export class EventCategoryFilterDto extends EventCategoryRefDto {
  @ApiProperty({ description: 'Published events in it.' }) eventCount!: number;
}

export class EventFiltersDto {
  @ApiProperty({
    type: [Number],
    description: 'Years with a published event, latest first.',
  })
  years!: number[];
  @ApiProperty({
    type: [EventCategoryFilterDto],
    description: 'Active categories, and retired ones that still have events.',
  })
  categories!: EventCategoryFilterDto[];
}

/** EVT-08. */
export class PublicSpeakerDto {
  @ApiProperty() name!: string;
  @ApiProperty(nullable) designation!: string | null;
  @ApiProperty(nullable) photoUrl!: string | null;
  @ApiProperty(nullable) profileUrl!: string | null;
  @ApiProperty({
    ...nullable,
    description: 'Set when the speaker is a member with a public profile.',
  })
  memberSlug!: string | null;
}

export class EventPartnerDto {
  @ApiProperty() slug!: string;
  @ApiProperty() name!: string;
  @ApiProperty({ enum: PARTNER_TYPES }) type!: PartnerType;
  @ApiProperty(nullable) logoUrl!: string | null;
  @ApiProperty(nullable) website!: string | null;
}

/** A published event (EVT-07, EVT-08, EVT-10). */
export class PublicEventDto extends PublicEventCardDto {
  @ApiProperty({ ...nullable, description: 'Sanitised HTML.' })
  description!: string | null;
  @ApiProperty(nullable) onlineUrl!: string | null;
  @ApiProperty({ type: [PublicSpeakerDto] }) speakers!: PublicSpeakerDto[];
  @ApiProperty({ type: [EventPartnerDto] }) partners!: EventPartnerDto[];
  @ApiProperty({ ...nullable, description: 'Sanitised HTML.' })
  reportContent!: string | null;
  @ApiProperty(nullable) reportFileUrl!: string | null;
  @ApiProperty({ ...nullable, description: 'Its photo album (GAL-06).' })
  albumSlug!: string | null;
  @ApiProperty({
    type: PublicRegistrationDto,
    nullable: true,
    description: 'Null when the event does not take registrations.',
  })
  registration!: PublicRegistrationDto | null;
  @ApiProperty({ description: 'People confirmed to have taken part (EVT-12).' })
  participantCount!: number;
  @ApiProperty({
    type: [PublicParticipantDto],
    nullable: true,
    description:
      'Members with a public profile. Null when the event does not show them.',
  })
  participants!: PublicParticipantDto[] | null;
}

export class AdminEventRowDto extends PublicEventCardDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty({ ...nullable, description: 'Null for a draft.' })
  publishedAt!: string | null;
  @ApiProperty(nullable) deletedAt!: string | null;
}

export class AdminEventListDto {
  @ApiProperty({ type: [AdminEventRowDto] }) items!: AdminEventRowDto[];
  @ApiProperty() total!: number;
  @ApiProperty() page!: number;
  @ApiProperty() pageSize!: number;
}

export class AdminSpeakerDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty(nullable) memberId!: string | null;
  @ApiProperty() name!: string;
  @ApiProperty(nullable) designation!: string | null;
  @ApiProperty(nullable) photoUrl!: string | null;
  @ApiProperty(nullable) profileUrl!: string | null;
}

export class AdminEventDto extends AdminEventRowDto {
  @ApiProperty({ format: 'uuid' }) categoryId!: string;
  @ApiProperty(nullable) description!: string | null;
  @ApiProperty(nullable) onlineUrl!: string | null;
  @ApiProperty(nullable) reportContent!: string | null;
  @ApiProperty(nullable) reportFileUrl!: string | null;
  @ApiProperty({ type: [String] }) partnerIds!: string[];
  @ApiProperty({ type: [AdminSpeakerDto] }) speakers!: AdminSpeakerDto[];
  @ApiProperty({ type: AdminRegistrationDto })
  registration!: AdminRegistrationDto;
  @ApiProperty() showParticipants!: boolean;
  @ApiProperty({ format: 'date-time' }) createdAt!: string;
  @ApiProperty({ format: 'date-time' }) updatedAt!: string;
}

export class AdminCategoryDto extends EventCategoryRefDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty(nullable) description!: string | null;
  @ApiProperty() isActive!: boolean;
  @ApiProperty({ description: 'Events in it, archived ones included.' })
  eventCount!: number;
}

export class EventPartnerOptionDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty() name!: string;
}

/** What the event form can choose from. */
export class EventOptionsDto {
  @ApiProperty({ type: [EventPartnerOptionDto] })
  partners!: EventPartnerOptionDto[];
  @ApiProperty({ type: [ParticipationRoleDto], description: 'In order.' })
  participationRoles!: ParticipationRoleDto[];
}

/** A member to pick as a speaker or participant. */
export class MemberOptionDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty() fullName!: string;
  @ApiProperty(nullable) department!: string | null;
  @ApiProperty(nullable) batch!: string | null;
  @ApiProperty(nullable) photoUrl!: string | null;
}
