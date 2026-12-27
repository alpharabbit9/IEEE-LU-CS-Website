import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../../common/database/prisma.service.js';
import type { Prisma } from '../../generated/prisma/client.js';
import {
  type MemberName,
  MemberLookupService,
} from '../../members/member-lookup.service.js';
import { AuditEntityType, AuditSystemSource } from '../audit-actions.js';
import {
  computeChanges,
  readSource,
  readSubject,
  readVia,
} from './audit-changes.js';
import type {
  AuditActorDto,
  AuditLogDto,
  AuditLogListDto,
} from './dto/audit-log.dto.js';
import type { ListAuditLogsQueryDto } from './dto/list-audit-logs.query.js';

/** Labels for operations audited without a person (ADR 0005 §4). */
const SYSTEM_LABELS: Record<string, string> = {
  [AuditSystemSource.BOOTSTRAP_SUPER_ADMIN]: 'System: first Super Admin setup',
  [AuditSystemSource.ROSTER_IMPORT]: 'System: roster import',
};

const LOG_SELECT = {
  id: true,
  actorUserId: true,
  action: true,
  entityType: true,
  entityId: true,
  beforeData: true,
  afterData: true,
  createdAt: true,
} satisfies Prisma.AuditLogSelect;

type LogRow = Prisma.AuditLogGetPayload<{ select: typeof LOG_SELECT }>;

/** How each audited entity names the person it is about. Unlisted types have no subject. */
const SUBJECT_KEYS: Record<string, (entityId: string) => SubjectKey | null> = {
  [AuditEntityType.MEMBER]: (id) => ({ memberId: id }),
  // `<auth user id>:<role id>` (RoleAssignmentService).
  [AuditEntityType.USER_ROLE]: (id) => ({ userId: id.split(':')[0] }),
  [AuditEntityType.ADMIN_SCOPES]: (id) => ({ userId: id }),
};

type SubjectKey = { memberId: string } | { userId: string };

/**
 * Read side of `audit_logs` (ADM-06, plan.md Phase 07). Consumes rows exactly as other modules
 * wrote them; this service never writes, edits or deletes one.
 */
@Injectable()
export class AuditLogsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly members: MemberLookupService,
  ) {}

  async list(query: ListAuditLogsQueryDto): Promise<AuditLogListDto> {
    const where = await this.where(query);
    const [rows, total] = await Promise.all([
      this.prisma.auditLog.findMany({
        where,
        select: LOG_SELECT,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
      }),
      this.prisma.auditLog.count({ where }),
    ]);
    return {
      items: await this.toDtos(rows),
      total,
      page: query.page,
      pageSize: query.pageSize,
    };
  }

  private async where(
    query: ListAuditLogsQueryDto,
  ): Promise<Prisma.AuditLogWhereInput> {
    const from = query.from ? new Date(query.from) : undefined;
    const to = query.to ? new Date(query.to) : undefined;
    if (from && to && from > to) {
      throw new BadRequestException(
        'The start of the date range must not be after its end.',
      );
    }

    const where: Prisma.AuditLogWhereInput = {
      ...(query.action ? { action: query.action } : {}),
      ...(query.entityType ? { entityType: query.entityType } : {}),
      ...(from || to
        ? {
            createdAt: {
              ...(from ? { gte: from } : {}),
              ...(to ? { lt: to } : {}),
            },
          }
        : {}),
    };
    if (query.actor) {
      // No match means no entries, not "every entry".
      where.actorUserId = {
        in: await this.members.userIdsMatching(query.actor),
      };
    }
    return where;
  }

  private async toDtos(rows: readonly LogRow[]): Promise<AuditLogDto[]> {
    const subjectKeys = rows.map(
      (row) => SUBJECT_KEYS[row.entityType]?.(row.entityId) ?? null,
    );
    const userIds = [
      ...rows.flatMap((row) => (row.actorUserId ? [row.actorUserId] : [])),
      ...subjectKeys.flatMap((key) =>
        key && 'userId' in key ? [key.userId] : [],
      ),
    ];
    const memberIds = subjectKeys.flatMap((key) =>
      key && 'memberId' in key ? [key.memberId] : [],
    );
    const [byUser, byMember] = await Promise.all([
      this.members.namesByUserIds(userIds),
      this.members.namesByMemberIds(memberIds),
    ]);

    return rows.map((row, index) => {
      const key = subjectKeys[index];
      const subject = key
        ? lookup(key, byUser, byMember)?.fullName
        : readSubject(row.afterData);
      return {
        id: row.id,
        createdAt: row.createdAt.toISOString(),
        action: row.action,
        entityType: row.entityType,
        actor: actorOf(row, byUser),
        subject: subject ? { name: subject } : null,
        via: readVia(row.afterData),
        changes: computeChanges(row.beforeData, row.afterData),
      };
    });
  }
}

function lookup(
  key: SubjectKey,
  byUser: Map<string, MemberName>,
  byMember: Map<string, MemberName>,
): MemberName | undefined {
  return 'userId' in key ? byUser.get(key.userId) : byMember.get(key.memberId);
}

function actorOf(row: LogRow, byUser: Map<string, MemberName>): AuditActorDto {
  if (row.actorUserId === null) {
    const source = readSource(row.afterData);
    return {
      kind: 'SYSTEM',
      name: (source && SYSTEM_LABELS[source]) ?? 'System',
    };
  }
  const member = byUser.get(row.actorUserId);
  return member
    ? { kind: 'MEMBER', name: member.fullName }
    : { kind: 'UNKNOWN', name: 'Unknown account' };
}
