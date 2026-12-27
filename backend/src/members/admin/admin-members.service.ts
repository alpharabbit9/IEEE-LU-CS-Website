import { StatisticsSignal } from '../../statistics/statistics-signal.js';
import { Injectable } from '@nestjs/common';
import { RoleAssignmentService } from '../../access-control/role-assignment.service.js';
import { ADMIN_ROLES } from '../../access-control/role-codes.js';
import { AuditAction, AuditEntityType } from '../../audit/audit-actions.js';
import { AuditService } from '../../audit/audit.service.js';
import type { Principal } from '../../auth/principal.js';
import {
  MULTI_STEP_TRANSACTION_TIMEOUT_MS,
  PrismaService,
} from '../../common/database/prisma.service.js';
import { chapterToday, fromDateText } from '../../common/dates.js';
import {
  EmailAlreadyRegisteredException,
  StudentIdAlreadyRegisteredException,
} from '../../common/errors/app-exceptions.js';
import { Prisma } from '../../generated/prisma/client.js';
import type {
  ChangeStatusDto,
  CreateMemberDto,
  SettableStatus,
  UpdateMemberDto,
} from '../dto/admin-member-input.dto.js';
import { replaceLinks } from '../member-links.js';
import { MemberPhotoService } from '../member-photo.service.js';
import {
  IeeeIdAlreadyRegisteredException,
  invalidField,
  MemberEmailLinkedException,
  MemberHasAdminRoleException,
  memberNotFound,
} from '../members.errors.js';
import { MembersService } from '../members.service.js';
import { normalizeIeeeId } from '../roster-identity.js';
import {
  memberChanges,
  type MemberRecord,
  RECORD_INCLUDE,
} from './member-snapshot.js';

type Tx = Prisma.TransactionClient;

/** Member administration (plan.md Phase 17). Every change locks the row and is audited with it. */
@Injectable()
export class AdminMembersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly members: MembersService,
    private readonly roles: RoleAssignmentService,
    private readonly photos: MemberPhotoService,
    private readonly audit: AuditService,
    private readonly statistics: StatisticsSignal,
  ) {}

  /** @returns the new member's id. */
  create(principal: Principal, dto: CreateMemberDto): Promise<string> {
    const joiningDate = toDate(dto.joiningDate) ?? null;
    const alumniSince = alumniDate(dto.status, dto.alumniSince, joiningDate);
    return this.transaction(async (tx) => {
      const ieeeId = dto.ieeeId ? normalizeIeeeId(dto.ieeeId) : null;
      await assertUnused(tx, null, { ...dto, ieeeId });
      const { id } = await this.members.createMember(
        {
          fullName: dto.fullName,
          membershipStatusCode: dto.status,
          email: dto.email,
          phone: dto.phone,
          studentId: dto.studentId,
          ieeeId,
          department: dto.department,
          batch: dto.batch,
          details: {
            preferredName: dto.preferredName,
            bio: dto.bio,
            university: dto.university,
            section: dto.section,
            joiningDate,
            alumniSince,
            ieeeMembershipStatus: dto.ieeeMembershipStatus,
            ieeeCsMembershipStatus: dto.ieeeCsMembershipStatus,
          },
          actor: { userId: principal.userId },
          via: 'dashboard',
        },
        tx,
      );
      if (dto.links) await replaceLinks(tx, id, dto.links);
      return id;
    });
  }

  update(
    principal: Principal,
    id: string,
    { links, ...dto }: UpdateMemberDto,
  ): Promise<void> {
    return this.transaction(async (tx) => {
      const before = await lockLive(tx, id);
      const ieeeId = dto.ieeeId ? normalizeIeeeId(dto.ieeeId) : dto.ieeeId;
      const joiningDate = toDate(dto.joiningDate);
      if (
        before.userId &&
        dto.email !== undefined &&
        dto.email !== (before.email?.toLowerCase() ?? null)
      ) {
        throw new MemberEmailLinkedException();
      }
      if (joiningDate && before.alumniSince && joiningDate > before.alumniSince)
        throw invalidField(
          'joiningDate',
          'The joining date must not be after the alumni date.',
        );
      await assertUnused(tx, id, { ...dto, ieeeId });
      await tx.member.update({
        where: { id },
        // Fields that were not sent are undefined, which Prisma leaves alone.
        data: { ...dto, ieeeId, joiningDate },
      });
      if (links) await replaceLinks(tx, id, links);
      const after = await read(tx, id);
      const changes = memberChanges(before, after);
      if (changes) {
        await this.record(tx, principal, AuditAction.UPDATE, after, changes);
      }
    });
  }

  /** Alumni keep their public page (ALU-02); the history row keeps who, when and why. */
  changeStatus(
    principal: Principal,
    id: string,
    dto: ChangeStatusDto,
  ): Promise<void> {
    return this.transaction(async (tx) => {
      const before = await lockLive(tx, id);
      const alumniSince = alumniDate(
        dto.status,
        dto.alumniSince,
        before.joiningDate,
      );
      const sameStatus = before.membershipStatus.code === dto.status;
      if (sameStatus && +(before.alumniSince ?? 0) === +(alumniSince ?? 0)) {
        return;
      }
      const status = await tx.membershipStatus.findUniqueOrThrow({
        where: { code: dto.status },
        select: { id: true },
      });
      const after = await tx.member.update({
        where: { id },
        data: { membershipStatusId: status.id, alumniSince },
        include: RECORD_INCLUDE,
      });
      // Correcting only the alumni date is not a new status.
      if (!sameStatus) {
        await tx.membershipStatusHistory.create({
          data: {
            memberId: id,
            fromStatusId: before.membershipStatusId,
            toStatusId: status.id,
            changedBy: principal.userId,
            reason: dto.reason ?? null,
          },
        });
      }
      await this.record(tx, principal, AuditAction.STATUS_CHANGE, after, {
        before: statusOf(before),
        after: statusOf(after),
      });
    });
  }

  /** Hides the member everywhere and ends their access; nothing is destroyed (ADM-05). */
  remove(principal: Principal, id: string): Promise<void> {
    return this.transaction(async (tx) => {
      const before = await lockLive(tx, id);
      if (before.userId) {
        const roles =
          (await this.roles.rolesByUser([before.userId], tx)).get(
            before.userId,
          ) ?? [];
        if (roles.some((role) => ADMIN_ROLES.includes(role))) {
          throw new MemberHasAdminRoleException();
        }
      }
      await tx.member.update({
        where: { id },
        data: { deletedAt: new Date() },
      });
      await this.record(tx, principal, AuditAction.DELETE, before, {
        before: { fullName: before.fullName, slug: before.slug },
      });
    });
  }

  restore(principal: Principal, id: string): Promise<void> {
    return this.transaction(async (tx) => {
      const row = await lock(tx, id);
      if (!row.deletedAt) return;
      await tx.member.update({ where: { id }, data: { deletedAt: null } });
      await this.record(tx, principal, AuditAction.RESTORE, row, {
        after: { fullName: row.fullName, slug: row.slug },
      });
    });
  }

  setPhoto(principal: Principal, id: string, file: Buffer): Promise<void> {
    return this.photos.set(id, file, this.auditPhoto(principal, id));
  }

  removePhoto(principal: Principal, id: string): Promise<void> {
    return this.photos.remove(id, this.auditPhoto(principal, id));
  }

  private auditPhoto(principal: Principal, id: string) {
    return (
      tx: Tx,
      change: { fullName: string; before: string | null; after: string | null },
    ) =>
      this.record(
        tx,
        principal,
        AuditAction.UPDATE,
        { id, fullName: change.fullName },
        {
          before: { photoUrl: change.before },
          after: { photoUrl: change.after },
        },
      );
  }

  private async transaction<T>(work: (tx: Tx) => Promise<T>): Promise<T> {
    const result = await this.prisma.$transaction(work, {
      timeout: MULTI_STEP_TRANSACTION_TIMEOUT_MS,
    });
    this.statistics.invalidate();
    return result;
  }

  private record(
    tx: Tx,
    principal: Principal,
    action: AuditAction,
    member: { id: string; fullName: string },
    data: { before?: Prisma.InputJsonObject; after?: Prisma.InputJsonObject },
  ): Promise<void> {
    return this.audit.record(
      {
        actor: { userId: principal.userId },
        action,
        entityType: AuditEntityType.MEMBER,
        entityId: member.id,
        ...data,
      },
      tx,
    );
  }
}

const toDate = (text: string | null | undefined): Date | null | undefined =>
  text ? fromDateText(text) : text === undefined ? undefined : null;

const statusOf = (row: MemberRecord): Prisma.InputJsonObject => ({
  membershipStatus: row.membershipStatus.code,
  alumniSince: row.alumniSince?.toISOString().slice(0, 10) ?? null,
});

const read = (tx: Tx, id: string): Promise<MemberRecord> =>
  tx.member.findUniqueOrThrow({ where: { id }, include: RECORD_INCLUDE });

async function lock(tx: Tx, id: string): Promise<MemberRecord> {
  const [found] = await tx.$queryRaw<
    unknown[]
  >`SELECT id FROM members WHERE id = ${id}::uuid FOR UPDATE`;
  if (!found) throw memberNotFound();
  return read(tx, id);
}

async function lockLive(tx: Tx, id: string): Promise<MemberRecord> {
  const row = await lock(tx, id);
  if (row.deletedAt) throw memberNotFound();
  return row;
}

/** Alumni need a date (ALU-01); every other status has none, the history keeps the old one. */
function alumniDate(
  status: SettableStatus,
  text: string | null | undefined,
  joiningDate: Date | null,
): Date | null {
  if (status !== 'ALUMNI') return null;
  if (!text) {
    throw invalidField(
      'alumniSince',
      'Enter the date they became an alumnus or alumna.',
    );
  }
  const date = fromDateText(text);
  if (date > chapterToday()) {
    throw invalidField('alumniSince', 'This date is in the future.');
  }
  if (joiningDate && date < joiningDate) {
    throw invalidField(
      'alumniSince',
      'This date must not be before the joining date.',
    );
  }
  return date;
}

/**
 * Removed members still hold their email and numbers, as the unique indexes do. The indexes are
 * case-sensitive, so this check is the one that sees "A@x.org" and "a@x.org" as the same.
 */
async function assertUnused(
  tx: Tx,
  ownId: string | null,
  values: {
    email?: string | null;
    studentId?: string | null;
    ieeeId?: string | null;
  },
): Promise<void> {
  const checks = [
    ['email', () => new EmailAlreadyRegisteredException()],
    ['studentId', () => new StudentIdAlreadyRegisteredException()],
    ['ieeeId', () => new IeeeIdAlreadyRegisteredException()],
  ] as const;
  // Serialises the check with other admin edits; without it two could pass together.
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('members.identity'))`;
  for (const [field, conflict] of checks) {
    const value = values[field];
    if (!value) continue;
    const owner = await tx.member.findFirst({
      where: {
        [field]: { equals: value, mode: 'insensitive' },
        ...(ownId && { id: { not: ownId } }),
      },
      select: { id: true },
    });
    if (owner) throw conflict();
  }
}
