import { ApiProperty } from '@nestjs/swagger';
import {
  CERTIFICATE_TYPES,
  type CertificateType,
} from '../certificate-types.js';

const nullable = { type: String, nullable: true } as const;

/** On a public profile (PRIV-03): the facts anyone can verify, no file. */
export class MemberCertificateDto {
  @ApiProperty() title!: string;
  @ApiProperty({ enum: CERTIFICATE_TYPES }) type!: CertificateType;
  @ApiProperty({ ...nullable, description: 'The event or the achievement.' })
  event!: string | null;
  @ApiProperty({ format: 'date' }) issueDate!: string;
  @ApiProperty() verificationCode!: string;
}

/** For the member it belongs to (CER-08). */
export class MyCertificateDto extends MemberCertificateDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty() verifyUrl!: string;
  @ApiProperty({ description: 'SVG as a data address.' }) qrCode!: string;
  @ApiProperty({ ...nullable, format: 'date-time' }) revokedAt!: string | null;
}
