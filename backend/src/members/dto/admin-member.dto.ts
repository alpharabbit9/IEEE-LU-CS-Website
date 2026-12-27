import { ApiProperty } from '@nestjs/swagger';
import { MemberLinkDto } from './member-link.dto.js';
import { PrivacySettingsDto } from './self-member.dto.js';

export class AdminMemberListItemDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty() slug!: string;
  @ApiProperty() fullName!: string;
  @ApiProperty({ type: String, nullable: true }) preferredName!: string | null;
  @ApiProperty({ type: String, nullable: true }) photoUrl!: string | null;
  @ApiProperty({ type: String, nullable: true }) email!: string | null;
  @ApiProperty({ type: String, nullable: true }) department!: string | null;
  @ApiProperty({ type: String, nullable: true }) batch!: string | null;
  @ApiProperty() membershipStatus!: string;
  @ApiProperty({ description: 'Whether the person can sign in.' })
  hasAccount!: boolean;
  @ApiProperty({ type: String, format: 'date-time' }) createdAt!: string;
  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  deletedAt!: string | null;
}

export class AdminMemberListDto {
  @ApiProperty({ type: [AdminMemberListItemDto] })
  items!: AdminMemberListItemDto[];
  @ApiProperty() total!: number;
  @ApiProperty() page!: number;
  @ApiProperty() pageSize!: number;
}

export class StatusChangeDto {
  @ApiProperty({ type: String, nullable: true }) from!: string | null;
  @ApiProperty() to!: string;
  @ApiProperty({ type: String, format: 'date-time' }) changedAt!: string;
  @ApiProperty({ type: String, nullable: true }) changedBy!: string | null;
  @ApiProperty({ type: String, nullable: true }) reason!: string | null;
}

export class AdminMemberDto extends AdminMemberListItemDto {
  @ApiProperty({ type: String, nullable: true }) phone!: string | null;
  @ApiProperty({ type: String, nullable: true }) studentId!: string | null;
  @ApiProperty({ type: String, nullable: true }) ieeeId!: string | null;
  @ApiProperty({ type: String, nullable: true }) university!: string | null;
  @ApiProperty({ type: String, nullable: true }) section!: string | null;
  @ApiProperty({ type: String, nullable: true }) bio!: string | null;
  @ApiProperty({ type: String, format: 'date', nullable: true })
  joiningDate!: string | null;
  @ApiProperty({ type: String, format: 'date', nullable: true })
  alumniSince!: string | null;
  @ApiProperty({ type: String, nullable: true })
  ieeeMembershipStatus!: string | null;
  @ApiProperty({ type: String, nullable: true })
  ieeeCsMembershipStatus!: string | null;
  @ApiProperty({ type: [MemberLinkDto] }) links!: MemberLinkDto[];
  @ApiProperty({ type: PrivacySettingsDto }) privacy!: PrivacySettingsDto;
  @ApiProperty({ type: [StatusChangeDto], description: 'Newest first.' })
  statusHistory!: StatusChangeDto[];
  @ApiProperty({ type: String, format: 'date-time' }) updatedAt!: string;
}
