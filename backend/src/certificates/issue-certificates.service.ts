import { Injectable, NotFoundException } from '@nestjs/common';
import { AuditAction, AuditEntityType } from '../audit/audit-actions.js';
import { AuditService } from '../audit/audit.service.js';
import type { Principal } from '../auth/principal.js';
import { Clock } from '../common/clock.js';
import { PrismaService } from '../common/database/prisma.service.js';
import { chapterToday, fromDateText, toDateText } from '../common/dates.js';
import { invalidField } from '../common/errors/app-exceptions.js';
import { CertifiableAchievementsService } from '../content/achievements/certifiable-achievements.service.js';
import {
  type CertifiableParticipation,
  CertifiableParticipationsService,
} from '../events/participations/certifiable-participations.service.js';
import type { Prisma } from '../generated/prisma/client.js';
import { MemberContactService } from '../members/member-contact.service.js';
import { NotificationService } from '../notifications/in-app/notification.service.js';
import {
  type CertificateType,
  DEFAULT_TITLES,
  typeOfRole,
} from './certificate-types.js';
import { CertificateAlreadyIssuedException } from './certificates.errors.js';
import type {
  BulkIssueDto,
  BulkIssueResultDto,
  IssueCertificateDto,
} from './dto/admin-certificate.dto.js';
import { newVerificationCode } from './verification-code.js';

/** What a certificate is about to be issued for. The type follows from it and is never chosen. */
interface Source {
  memberId: string;
  type: CertificateType;
  occasion: string;
  link: Pick<
    Prisma.CertificateCreateManyInput,
    'eventId' | 'participationId' | 'achievementId'
  >;
}

/** CER-01, CER-09. One valid certificate per participation or achievement; the database holds that. */
@Injectable()
export class IssueCertificatesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly participations: CertifiableParticipationsService,
    private readonly achievements: CertifiableAchievementsService,
    private readonly contacts: MemberContactService,
    private readonly notifications: NotificationService,
    private readonly audit: AuditService,
    private readonly clock: Clock,
  ) {}

  /** Returns the id of the new certificate. */
  async issue(principal: Principal, dto: IssueCertificateDto): Promise<string> {
    const source = await this.sourceOf(dto);
    const [created] = await this.create(principal, [source], dto);
    if (!created) throw new CertificateAlreadyIssuedException();
    return created.id;
  }

  /** Everyone at once or nobody; who already has a valid one is skipped, so it can be repeated. */
  async issueMany(
    principal: Principal,
    dto: BulkIssueDto,
  ): Promise<BulkIssueResultDto> {
    const found = await this.participations.byIds(dto.participationIds);
    const people = found.filter(({ event }) => event.id === dto.eventId);
    if (people.length !== dto.participationIds.length) {
      throw invalidField(
        'participationIds',
        'Someone on this list is no longer on record for this event.',
      );
    }
    const created = await this.create(principal, people.map(toSource), dto);
    const issued = new Set(created.map((row) => row.participationId));
    return {
      issued: issued.size,
      skipped: people
        .filter(({ id }) => !issued.has(id))
        .map(({ memberName }) => memberName),
    };
  }

  private async sourceOf({
    participationId,
    achievementId,
  }: IssueCertificateDto): Promise<Source> {
    if (Boolean(participationId) === Boolean(achievementId)) {
      throw invalidField(
        'participationId',
        'Choose either a participation or an achievement.',
      );
    }
    if (participationId) {
      const [one] = await this.participations.byIds([participationId]);
      if (!one)
        throw new NotFoundException('This participation is not on record.');
      return toSource(one);
    }
    const one = await this.achievements.byId(achievementId!);
    if (!one) throw new NotFoundException('This achievement is not published.');
    return {
      memberId: one.memberId,
      type: 'ACHIEVEMENT',
      occasion: one.title,
      link: { achievementId: one.id },
    };
  }

  private async create(
    principal: Principal,
    sources: Source[],
    details: { title?: string | null; issueDate?: string },
  ) {
    const today = toDateText(chapterToday(this.clock.now()))!;
    const issueDate = details.issueDate ?? today;
    if (issueDate > today) {
      throw invalidField('issueDate', 'This date is in the future.');
    }
    const occasions = new Map(
      sources.map(({ link, occasion }) => [
        link.participationId ?? link.achievementId,
        occasion,
      ]),
    );
    return this.prisma.$transaction(async (tx) => {
      // Two admins pressing the button together: the unique index lets one row through per source,
      // and only the rows really written come back.
      const created = await tx.certificate.createManyAndReturn({
        data: sources.map(({ memberId, type, link }) => ({
          ...link,
          memberId,
          certificateType: type,
          title: details.title ?? DEFAULT_TITLES[type],
          issueDate: fromDateText(issueDate),
          issuedBy: principal.userId,
          verificationCode: newVerificationCode(),
        })),
        skipDuplicates: true,
        include: { member: { select: { fullName: true } } },
      });
      for (const row of created) {
        await this.audit.record(
          {
            actor: { userId: principal.userId },
            action: AuditAction.ISSUE,
            entityType: AuditEntityType.CERTIFICATE,
            entityId: row.id,
            after: {
              title: row.title,
              issueDate,
              occasion: occasions.get(row.participationId ?? row.achievementId),
              subject: row.member.fullName,
            },
          },
          tx,
        );
      }
      await this.notifications.add(
        tx,
        await this.contacts.userIdsOf([
          ...new Set(created.map((row) => row.memberId)),
        ]),
        {
          type: 'CERTIFICATE_ISSUED',
          title: 'You received a certificate',
          message: `It is for “${sources[0].occasion}”. You can download it now.`,
          data: {},
        },
      );
      return created;
    });
  }
}

const toSource = (one: CertifiableParticipation): Source => ({
  memberId: one.memberId,
  type: typeOfRole(one.roleCode),
  occasion: one.event.title,
  link: { participationId: one.id, eventId: one.event.id },
});
