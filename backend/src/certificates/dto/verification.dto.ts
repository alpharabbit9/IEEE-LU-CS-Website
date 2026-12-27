import { ApiProperty } from '@nestjs/swagger';
import {
  CERTIFICATE_TYPES,
  type CertificateType,
} from '../certificate-types.js';

export const VERIFICATION_STATUSES = ['VALID', 'REVOKED', 'INVALID'] as const;
export type VerificationStatus = (typeof VERIFICATION_STATUSES)[number];

const nullable = { type: String, nullable: true } as const;

/**
 * schema.md §35: these fields and no others. `INVALID` has the same shape with everything empty, so
 * an unknown code and a malformed one look alike.
 */
export class VerificationDto {
  @ApiProperty({ enum: VERIFICATION_STATUSES }) status!: VerificationStatus;
  @ApiProperty(nullable) recipient!: string | null;
  @ApiProperty(nullable) title!: string | null;
  @ApiProperty({ ...nullable, enum: CERTIFICATE_TYPES })
  type!: CertificateType | null;
  @ApiProperty({ ...nullable, description: 'The event or the achievement.' })
  event!: string | null;
  @ApiProperty({ ...nullable, format: 'date' }) issueDate!: string | null;
  @ApiProperty(nullable) issuedBy!: string | null;
  @ApiProperty({ ...nullable, format: 'date' }) revokedOn!: string | null;
}
