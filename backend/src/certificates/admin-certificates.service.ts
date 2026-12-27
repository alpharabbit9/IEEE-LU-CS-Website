import { Injectable } from '@nestjs/common';
import { AuditAction, AuditEntityType } from '../audit/audit-actions.js';
import { AuditService } from '../audit/audit.service.js';
import type { Principal } from '../auth/principal.js';
import { Clock } from '../common/clock.js';
import { PrismaService } from '../common/database/prisma.service.js';
import { toDateText } from '../common/dates.js';
import { CertifiableAchievementsService } from '../content/achievements/certifiable-achievements.service.js';
import { CertifiableParticipationsService } from '../events/participations/certifiable-participations.service.js';
import type { Prisma } from '../generated/prisma/client.js';
import { MemberLookupService } from '../members/member-lookup.service.js';
import { type CertificateType, typeOfRole } from './certificate-types.js';
import {
  type CertificateRow,
  occasionOf,
  WITH_NAMES,
} from './certificate-record.js';
import {
  CertificateAlreadyRevokedException,
  certificateNotFound,
} from './certificates.errors.js';
import type {
  CertifiableAchievementDto,
  CertifiablePeopleDto,
  CertificateDetailDto,
  CertificateListDto,
  CertificateRowDto,
  CertificatesQueryDto,
} from './dto/admin-certificate.dto.js';
import { CertificateLinks } from './render/certificate-links.service.js';

/** The dashboard's side: find, look at and revoke certificates, and see who could get one. */
@Injectable()
export class AdminCertificatesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly links: CertificateLinks,
    private readonly participations: CertifiableParticipationsService,
    private readonly achievements: CertifiableAchievementsService,
    private readonly members: MemberLookupService,
    private readonly audit: AuditService,
    private readonly clock: Clock,
  ) {}

  async list({
    search,
    type,
    status,
    eventId,
    page,
    pageSize,
  }: CertificatesQueryDto): Promise<CertificateListDto> {
    const contains = { contains: search, mode: 'insensitive' as const };
    const where: Prisma.CertificateWhereInput = {
      certificateType: type,
      eventId,
      ...(status && {
        revokedAt: status === 'REVOKED' ? { not: null } : null,
      }),
      ...(search && {
        OR: [
          { title: contains },
          { member: { fullName: contains } },
          { event: { title: contains } },
          { achievement: { title: contains } },
          { verificationCode: search.toUpperCase() },
        ],
      }),
    };
    const [rows, total] = await Promise.all([
      this.prisma.certificate.findMany({
        where,
        include: WITH_NAMES,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.certificate.count({ where }),
    ]);
    return { items: rows.map(toRow), total, page, pageSize };
  }

  async detail(id: string): Promise<CertificateDetailDto> {
    const row = await this.row(id);
    const names = await this.members.namesByUserIds(
      [row.issuedBy, row.revokedBy].filter((one) => one !== null),
    );
    return {
      ...toRow(row),
      issuedBy: names.get(row.issuedBy)?.fullName ?? null,
      verificationCode: row.verificationCode,
      verifyUrl: this.links.verifyUrl(row.verificationCode),
      qrCode: await this.links.qrImage(row.verificationCode),
      revokedAt: row.revokedAt?.toISOString() ?? null,
      revokedBy: (row.revokedBy && names.get(row.revokedBy)?.fullName) || null,
      revocationReason: row.revocationReason,
    };
  }

  /** CER-07: for good. A new one can be issued afterwards. */
  async revoke(
    principal: Principal,
    id: string,
    reason: string,
  ): Promise<CertificateDetailDto> {
    await this.prisma.$transaction(async (tx) => {
      const { count } = await tx.certificate.updateMany({
        where: { id, revokedAt: null },
        data: {
          revokedAt: this.clock.now(),
          revokedBy: principal.userId,
          revocationReason: reason,
        },
      });
      const row = await tx.certificate.findUnique({
        where: { id },
        include: WITH_NAMES,
      });
      if (!row) throw certificateNotFound();
      if (count === 0) throw new CertificateAlreadyRevokedException();
      await this.audit.record(
        {
          actor: { userId: principal.userId },
          action: AuditAction.REVOKE,
          entityType: AuditEntityType.CERTIFICATE,
          entityId: id,
          before: { status: 'VALID' },
          after: { status: 'REVOKED', reason, subject: row.member.fullName },
        },
        tx,
      );
    });
    return this.detail(id);
  }

  async people(eventId: string): Promise<CertifiablePeopleDto> {
    const [people, externalCount] = await Promise.all([
      this.participations.ofEvent(eventId),
      this.participations.externalCount(eventId),
    ]);
    const held = await this.prisma.certificate.findMany({
      where: { eventId, revokedAt: null },
      select: { participationId: true },
    });
    const holders = new Set(held.map((row) => row.participationId));
    return {
      externalCount,
      people: people.map(({ id, memberName, roleCode, roleName }) => ({
        participationId: id,
        name: memberName,
        roleCode,
        roleName,
        type: typeOfRole(roleCode),
        hasCertificate: holders.has(id),
      })),
    };
  }

  events(search: string) {
    return this.participations.events(search);
  }

  async achievementOptions(
    search: string,
  ): Promise<CertifiableAchievementDto[]> {
    const found = await this.achievements.search(search);
    const held = await this.prisma.certificate.findMany({
      where: {
        achievementId: { in: found.map(({ id }) => id) },
        revokedAt: null,
      },
      select: { achievementId: true },
    });
    const holders = new Set(held.map((row) => row.achievementId));
    return found.map(({ id, title, memberName }) => ({
      id,
      title,
      memberName,
      hasCertificate: holders.has(id),
    }));
  }

  async row(id: string): Promise<CertificateRow> {
    const row = await this.prisma.certificate.findUnique({
      where: { id },
      include: WITH_NAMES,
    });
    if (!row) throw certificateNotFound();
    return row;
  }
}

const toRow = (row: CertificateRow): CertificateRowDto => ({
  id: row.id,
  recipient: row.member.fullName,
  title: row.title,
  type: row.certificateType as CertificateType,
  event: occasionOf(row),
  issueDate: toDateText(row.issueDate)!,
  isRevoked: row.revokedAt !== null,
});
