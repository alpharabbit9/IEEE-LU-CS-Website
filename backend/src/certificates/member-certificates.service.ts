import { Injectable } from '@nestjs/common';
import type { Principal } from '../auth/principal.js';
import { PrismaService } from '../common/database/prisma.service.js';
import { toDateText } from '../common/dates.js';
import {
  type CertificateRow,
  occasionOf,
  WITH_NAMES,
} from './certificate-record.js';
import type { CertificateType } from './certificate-types.js';
import { certificateNotFound } from './certificates.errors.js';
import type {
  MemberCertificateDto,
  MyCertificateDto,
} from './dto/member-certificate.dto.js';
import { CertificateLinks } from './render/certificate-links.service.js';

const LATEST = [{ issueDate: 'desc' }, { id: 'desc' }] as const;

/** Certificates seen from the member: their own, and what their public profile shows. */
@Injectable()
export class MemberCertificatesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly links: CertificateLinks,
  ) {}

  /** MEM-09, PRIV-03. Revoked ones are left out (NC-14). */
  async publicOfMember(memberId: string): Promise<MemberCertificateDto[]> {
    const rows = await this.prisma.certificate.findMany({
      where: { memberId, revokedAt: null },
      include: WITH_NAMES,
      orderBy: [...LATEST],
    });
    return rows.map(toPublic);
  }

  /** CER-08. Revoked ones stay, so the member learns of it here and not from an employer. */
  async mine({ memberId }: Principal): Promise<MyCertificateDto[]> {
    const rows = await this.prisma.certificate.findMany({
      where: { memberId },
      include: WITH_NAMES,
      orderBy: [...LATEST],
    });
    return Promise.all(
      rows.map(async (row) => ({
        ...toPublic(row),
        id: row.id,
        verifyUrl: this.links.verifyUrl(row.verificationCode),
        qrCode: await this.links.qrImage(row.verificationCode),
        revokedAt: row.revokedAt?.toISOString() ?? null,
      })),
    );
  }

  /** Someone else's does not exist here. */
  async ownRow({ memberId }: Principal, id: string): Promise<CertificateRow> {
    const row = await this.prisma.certificate.findFirst({
      where: { id, memberId },
      include: WITH_NAMES,
    });
    if (!row) throw certificateNotFound();
    return row;
  }
}

const toPublic = (row: CertificateRow): MemberCertificateDto => ({
  title: row.title,
  type: row.certificateType as CertificateType,
  event: occasionOf(row),
  issueDate: toDateText(row.issueDate)!,
  verificationCode: row.verificationCode,
});
