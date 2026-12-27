import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsBoolean, IsOptional, ValidateNested } from 'class-validator';
import { OptionalText } from '../../common/validation/optional-fields.js';
import type { PrivacySettings } from '../privacy.js';
import { LinksField, MemberLinkDto } from './member-link.dto.js';

/** true = anyone can see it on the public profile (PRIV-04). */
export class PrivacySettingsDto implements PrivacySettings {
  @ApiProperty() @IsBoolean() email!: boolean;
  @ApiProperty() @IsBoolean() phone!: boolean;
  @ApiProperty() @IsBoolean() batch!: boolean;
  @ApiProperty() @IsBoolean() bio!: boolean;
  @ApiProperty() @IsBoolean() links!: boolean;
}

class PrivacyChangesDto extends PartialType(PrivacySettingsDto) {}

/** The whole list of what members change themselves (MEM-19); anything else is refused (MEM-20). */
export class UpdateMyProfileDto {
  @OptionalText(60)
  preferredName?: string | null;

  @OptionalText(1000)
  bio?: string | null;

  @IsOptional()
  @LinksField()
  links?: MemberLinkDto[];

  @ApiPropertyOptional({ type: PrivacyChangesDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => PrivacyChangesDto)
  privacy?: PrivacyChangesDto;
}

/** The member's own record, with what they may not change shown for reference. */
export class SelfMemberDto {
  @ApiProperty() slug!: string;
  @ApiProperty() fullName!: string;
  @ApiProperty({ type: String, nullable: true }) preferredName!: string | null;
  @ApiProperty({ type: String, nullable: true }) photoUrl!: string | null;
  @ApiProperty({ type: String, nullable: true }) bio!: string | null;
  @ApiProperty({ type: [MemberLinkDto] }) links!: MemberLinkDto[];
  @ApiProperty({ type: PrivacySettingsDto }) privacy!: PrivacySettingsDto;
  @ApiProperty({ type: String, nullable: true }) email!: string | null;
  @ApiProperty({ type: String, nullable: true }) phone!: string | null;
  @ApiProperty({ type: String, nullable: true }) studentId!: string | null;
  @ApiProperty({ type: String, nullable: true }) ieeeId!: string | null;
  @ApiProperty({ type: String, nullable: true }) university!: string | null;
  @ApiProperty({ type: String, nullable: true }) department!: string | null;
  @ApiProperty({ type: String, nullable: true }) batch!: string | null;
  @ApiProperty() membershipStatus!: string;
  @ApiProperty({ type: String, format: 'date', nullable: true })
  joiningDate!: string | null;
  @ApiProperty({ type: String, format: 'date', nullable: true })
  alumniSince!: string | null;
  @ApiProperty({ type: String, nullable: true })
  ieeeMembershipStatus!: string | null;
  @ApiProperty({ type: String, nullable: true })
  ieeeCsMembershipStatus!: string | null;
  @ApiProperty({ description: 'False while INACTIVE: the page answers 404.' })
  hasPublicProfile!: boolean;
}
