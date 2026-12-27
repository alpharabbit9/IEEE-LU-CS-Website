export const TYPE_LABELS = {
  PARTICIPATION: 'Participation',
  VOLUNTEER: 'Volunteer',
  ORGANIZER: 'Organizer',
  SPEAKER: 'Speaker',
  ACHIEVEMENT: 'Achievement',
  APPRECIATION: 'Appreciation',
} as const;

export type CertificateType = keyof typeof TYPE_LABELS;

/** Backend `MemberCertificateDto`. `event` is the event or the achievement. */
export interface MemberCertificate {
  title: string;
  type: CertificateType;
  event: string | null;
  issueDate: string;
  verificationCode: string;
}

/** Backend `MyCertificateDto`. */
export interface MyCertificate extends MemberCertificate {
  id: string;
  verifyUrl: string;
  /** An image as a data address. */
  qrCode: string;
  revokedAt: string | null;
}

export type Verification =
  | {
      status: 'VALID' | 'REVOKED';
      recipient: string;
      title: string;
      type: CertificateType;
      event: string | null;
      issueDate: string;
      issuedBy: string;
      revokedOn: string | null;
    }
  | { status: 'INVALID' };

export interface CertificateRow {
  id: string;
  recipient: string;
  title: string;
  type: CertificateType;
  event: string | null;
  issueDate: string;
  isRevoked: boolean;
}

export interface CertificateList {
  items: CertificateRow[];
  total: number;
  page: number;
  pageSize: number;
}

export interface CertificateDetail extends CertificateRow {
  issuedBy: string | null;
  verificationCode: string;
  verifyUrl: string;
  qrCode: string;
  revokedAt: string | null;
  revokedBy: string | null;
  revocationReason: string | null;
}

export interface CertifiableEvent {
  id: string;
  title: string;
}

export interface CertifiablePerson {
  participationId: string;
  name: string;
  roleCode: string;
  roleName: string;
  type: CertificateType;
  hasCertificate: boolean;
}

export interface CertifiablePeople {
  people: CertifiablePerson[];
  externalCount: number;
}

export interface CertifiableAchievement {
  id: string;
  title: string;
  memberName: string;
  hasCertificate: boolean;
}

export interface BulkResult {
  issued: number;
  skipped: string[];
}
