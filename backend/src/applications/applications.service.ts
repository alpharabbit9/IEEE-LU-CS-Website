import { Injectable, NotFoundException } from '@nestjs/common';
import { isFromBot } from '../common/bot-check/bot-check.js';
import { PrismaService } from '../common/database/prisma.service.js';
import { Prisma } from '../generated/prisma/client.js';
import { ApplicationStatus } from '../generated/prisma/enums.js';
import { MemberLookupService } from '../members/member-lookup.service.js';
import { applicationReceivedEmail } from '../notifications/email/application.templates.js';
import { EmailService } from '../notifications/email/email.service.js';
import { ApplicationAlreadyOpenException } from './applications.errors.js';
import type {
  ApplicationDetailDto,
  ApplicationListDto,
  ApplicationSummaryDto,
  ListApplicationsQueryDto,
} from './dto/admin-application.dto.js';
import type { CreateApplicationDto } from './dto/create-application.dto.js';

export const OPEN_STATUSES: ApplicationStatus[] = [
  ApplicationStatus.SUBMITTED,
  ApplicationStatus.UNDER_REVIEW,
];

const SUMMARY_SELECT = {
  id: true,
  name: true,
  email: true,
  department: true,
  batch: true,
  status: true,
  createdAt: true,
} satisfies Prisma.ApplicationSelect;

type SummaryRow = Prisma.ApplicationGetPayload<{
  select: typeof SUMMARY_SELECT;
}>;

/** Receiving applications and reading them back; decisions live in ApplicationReviewService. */
@Injectable()
export class ApplicationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly members: MemberLookupService,
    private readonly email: EmailService,
  ) {}

  /** APP-01. The answer never says whether the applicant is already known to the chapter. */
  async submit(dto: CreateApplicationDto): Promise<void> {
    if (isFromBot(dto)) return;

    let id: string;
    try {
      ({ id } = await this.prisma.application.create({
        data: {
          name: dto.name,
          email: dto.email,
          phone: dto.phone,
          studentId: dto.studentId,
          department: dto.department,
          batch: dto.batch,
          ieeeMembershipNumber: dto.ieeeMembershipNumber ?? null,
          interests: dto.interests,
          motivation: dto.motivation,
        },
        select: { id: true },
      }));
    } catch (error) {
      // The only unique rule besides the random id is "one open application per address".
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ApplicationAlreadyOpenException();
      }
      throw error;
    }
    void this.email.trySend(
      { to: dto.email, ...applicationReceivedEmail() },
      { applicationId: id },
    );
  }

  async list(query: ListApplicationsQueryDto): Promise<ApplicationListDto> {
    const contains = { contains: query.search, mode: 'insensitive' } as const;
    const direction = query.sort === 'oldest' ? 'asc' : 'desc';
    const where: Prisma.ApplicationWhereInput = {
      ...(query.status && {
        status: query.status === 'OPEN' ? { in: OPEN_STATUSES } : query.status,
      }),
      ...(query.search && {
        OR: [{ name: contains }, { email: contains }, { studentId: contains }],
      }),
    };
    const [rows, total] = await Promise.all([
      this.prisma.application.findMany({
        where,
        select: SUMMARY_SELECT,
        orderBy: [{ createdAt: direction }, { id: direction }],
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
      }),
      this.prisma.application.count({ where }),
    ]);
    return {
      items: rows.map(toSummary),
      total,
      page: query.page,
      pageSize: query.pageSize,
    };
  }

  async get(id: string): Promise<ApplicationDetailDto> {
    const row = await this.prisma.application.findUnique({ where: { id } });
    if (!row) throw new NotFoundException('No such application.');
    const names = await this.members.namesByUserIds(
      row.reviewedBy ? [row.reviewedBy] : [],
    );
    return {
      ...toSummary(row),
      phone: row.phone,
      studentId: row.studentId,
      ieeeMembershipNumber: row.ieeeMembershipNumber,
      interests: row.interests,
      motivation: row.motivation,
      reviewedBy: row.reviewedBy
        ? (names.get(row.reviewedBy)?.fullName ?? null)
        : null,
      reviewedAt: row.reviewedAt?.toISOString() ?? null,
      reviewNotes: row.reviewNotes,
    };
  }
}

function toSummary(row: SummaryRow): ApplicationSummaryDto {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    department: row.department,
    batch: row.batch,
    status: row.status,
    createdAt: row.createdAt.toISOString(),
  };
}
