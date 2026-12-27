import { Injectable, NotFoundException } from '@nestjs/common';
import { AuditAction, AuditEntityType } from '../audit/audit-actions.js';
import { AuditService } from '../audit/audit.service.js';
import type { Principal } from '../auth/principal.js';
import { PrismaService } from '../common/database/prisma.service.js';
import type { Prisma } from '../generated/prisma/client.js';
import { ContactMessageStatus } from '../generated/prisma/enums.js';
import { MemberLookupService } from '../members/member-lookup.service.js';
import type {
  AdminContactMessageDto,
  AdminContactMessageListDto,
  ListContactMessagesQueryDto,
} from './dto/admin-contact-message.dto.js';

type Row = Prisma.ContactMessageGetPayload<object>;

/** The dashboard's side of the contact form: read messages and mark what became of them. */
@Injectable()
export class ContactInboxService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly members: MemberLookupService,
  ) {}

  async list(
    query: ListContactMessagesQueryDto,
  ): Promise<AdminContactMessageListDto> {
    const contains = { contains: query.search, mode: 'insensitive' } as const;
    const where: Prisma.ContactMessageWhereInput = {
      status: query.status ?? { not: ContactMessageStatus.SPAM },
      ...(query.search && {
        OR: [{ name: contains }, { email: contains }, { subject: contains }],
      }),
    };
    const [rows, total] = await Promise.all([
      this.prisma.contactMessage.findMany({
        where,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
      }),
      this.prisma.contactMessage.count({ where }),
    ]);
    return {
      items: await this.toDtos(rows),
      total,
      page: query.page,
      pageSize: query.pageSize,
    };
  }

  /** The audit row names the message by id only: what a visitor wrote never enters the log. */
  async changeStatus(
    principal: Principal,
    id: string,
    status: ContactMessageStatus,
  ): Promise<AdminContactMessageDto> {
    const row = await this.prisma.$transaction(async (tx) => {
      const current = await tx.contactMessage.findUnique({ where: { id } });
      if (!current) throw new NotFoundException('No such message.');
      if (current.status === status) return current;

      const isNew = status === ContactMessageStatus.NEW;
      const updated = await tx.contactMessage.update({
        where: { id },
        data: {
          status,
          handledBy: isNew ? null : principal.userId,
          handledAt: isNew ? null : new Date(),
        },
      });
      await this.audit.record(
        {
          actor: { userId: principal.userId },
          action: AuditAction.STATUS_CHANGE,
          entityType: AuditEntityType.CONTACT_MESSAGE,
          entityId: id,
          before: { status: current.status },
          after: { status },
        },
        tx,
      );
      return updated;
    });
    return (await this.toDtos([row]))[0];
  }

  private async toDtos(rows: Row[]): Promise<AdminContactMessageDto[]> {
    const names = await this.members.namesByUserIds(
      rows.flatMap(({ handledBy }) => handledBy ?? []),
    );
    return rows.map((row) => ({
      id: row.id,
      name: row.name,
      email: row.email,
      subject: row.subject,
      message: row.message,
      status: row.status,
      handledBy: row.handledBy
        ? (names.get(row.handledBy)?.fullName ?? null)
        : null,
      handledAt: row.handledAt?.toISOString() ?? null,
      createdAt: row.createdAt.toISOString(),
    }));
  }
}
