import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  ArrayUnique,
  IsIn,
  IsISO8601,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';
import { PageQueryDto } from '../../common/http/page-query.dto.js';
import { OptionalText } from '../../common/validation/optional-fields.js';
import {
  CERTIFICATE_TYPES,
  type CertificateType,
} from '../certificate-types.js';

/** One event never comes near this; it keeps a single request from holding the database for long. */
export const MAX_BULK = 500;

const nullable = { type: String, nullable: true } as const;
const blankToUndefined = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() || undefined : value;

class IssueDetailsDto {
  @OptionalText(120, 'Left out: the usual title of the type.')
  title?: string | null;

  @ApiPropertyOptional({
    format: 'date',
    description: 'Left out: today. Not in the future.',
  })
  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'Use a date like 2026-01-31.' })
  @IsISO8601({ strict: true }, { message: 'This date does not exist.' })
  issueDate?: string;
}

export class IssueCertificateDto extends IssueDetailsDto {
  @ApiPropertyOptional({
    format: 'uuid',
    description: 'Either this or `achievementId` (CER-01).',
  })
  @IsOptional()
  @IsUUID()
  participationId?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  achievementId?: string;
}

export class BulkIssueDto extends IssueDetailsDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  eventId!: string;

  @ApiProperty({
    type: [String],
    format: 'uuid',
    maxItems: MAX_BULK,
    description: 'Participations of this event.',
  })
  @ArrayMinSize(1, { message: 'Choose at least one person.' })
  @ArrayMaxSize(MAX_BULK)
  @ArrayUnique()
  @IsUUID(undefined, { each: true })
  participationIds!: string[];
}

export class BulkIssueResultDto {
  @ApiProperty() issued!: number;
  @ApiProperty({
    type: [String],
    description: 'Names of those who already had a valid one.',
  })
  skipped!: string[];
}

export class RevokeCertificateDto {
  @ApiProperty({ minLength: 3, maxLength: 1000 })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @MinLength(3, { message: 'Write why it is revoked.' })
  @MaxLength(1000)
  reason!: string;
}

export class CertificatesQueryDto extends PageQueryDto {
  @ApiPropertyOptional({ enum: CERTIFICATE_TYPES })
  @Transform(blankToUndefined)
  @IsOptional()
  @IsIn(CERTIFICATE_TYPES)
  type?: CertificateType;

  @ApiPropertyOptional({ enum: ['VALID', 'REVOKED'] })
  @Transform(blankToUndefined)
  @IsOptional()
  @IsIn(['VALID', 'REVOKED'])
  status?: 'VALID' | 'REVOKED';

  @ApiPropertyOptional({ format: 'uuid' })
  @Transform(blankToUndefined)
  @IsOptional()
  @IsUUID()
  eventId?: string;
}

export class CertificateRowDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty() recipient!: string;
  @ApiProperty() title!: string;
  @ApiProperty({ enum: CERTIFICATE_TYPES }) type!: CertificateType;
  @ApiProperty({ ...nullable, description: 'The event or the achievement.' })
  event!: string | null;
  @ApiProperty({ format: 'date' }) issueDate!: string;
  @ApiProperty() isRevoked!: boolean;
}

export class CertificateListDto {
  @ApiProperty({ type: [CertificateRowDto] }) items!: CertificateRowDto[];
  @ApiProperty() total!: number;
  @ApiProperty() page!: number;
  @ApiProperty() pageSize!: number;
}

export class CertificateDetailDto extends CertificateRowDto {
  @ApiProperty(nullable) issuedBy!: string | null;
  @ApiProperty() verificationCode!: string;
  @ApiProperty() verifyUrl!: string;
  @ApiProperty({ description: 'SVG as a data address.' }) qrCode!: string;
  @ApiProperty({ ...nullable, format: 'date-time' }) revokedAt!: string | null;
  @ApiProperty(nullable) revokedBy!: string | null;
  @ApiProperty(nullable) revocationReason!: string | null;
}

export class CertifiableEventDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty() title!: string;
}

export class CertifiablePersonDto {
  @ApiProperty({ format: 'uuid' }) participationId!: string;
  @ApiProperty() name!: string;
  @ApiProperty() roleCode!: string;
  @ApiProperty() roleName!: string;
  @ApiProperty({ enum: CERTIFICATE_TYPES }) type!: CertificateType;
  @ApiProperty({ description: 'Has a valid one already.' })
  hasCertificate!: boolean;
}

export class CertifiablePeopleDto {
  @ApiProperty({ type: [CertifiablePersonDto] })
  people!: CertifiablePersonDto[];
  @ApiProperty({ description: 'People from outside, who cannot get one.' })
  externalCount!: number;
}

export class CertifiableAchievementDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty() title!: string;
  @ApiProperty() memberName!: string;
  @ApiProperty() hasCertificate!: boolean;
}
