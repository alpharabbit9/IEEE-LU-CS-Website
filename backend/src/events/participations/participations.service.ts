import { Injectable, NotFoundException } from '@nestjs/common';
import { AuditAction } from '../../audit/audit-actions.js';
import type { Principal } from '../../auth/principal.js';
import { Clock } from '../../common/clock.js';
import { PrismaService } from '../../common/database/prisma.service.js';
import { Prisma } from '../../generated/prisma/client.js';
import { MemberLookupService } from '../../members/member-lookup.service.js';
import { EventChangesService, type Tx } from '../event-changes.service.js';
import { invalidField } from '../../common/errors/app-exceptions.js';
import {
  eventNotFound,
  ParticipationExistsException,
} from '../events.errors.js';
import type {
  AddParticipationsDto,
  ChangeParticipationRoleDto,
  ConfirmRegistrationsDto,
  ParticipationListDto,
  ParticipationResultDto,
  ParticipationRoleDto,
  ParticipationsQueryDto,
} from './participation.dto.js';

type Person =
  { memberId: string } | { externalName: string; externalEmail: string | null };

const LIVE_INCLUDE = {
  role: { select: { code: true, name: true } },
  member: { select: { fullName: true } },
} satisfies Prisma.EventParticipationInclude;
type Row = Prisma.EventParticipationGetPayload<{
  include: typeof LIVE_INCLUDE;
}>;

/**
 * Who took part and how (EVT-18..23): the source of member journeys and certificates. Every change
 * holds the event row, is saved whole or not at all, and is audited.
 */
@Injectable()
export class ParticipationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly changes: EventChangesService,
    private readonly members: MemberLookupService,
    private readonly clock: Clock,
  ) {}

  async list(
    eventId: string,
    query: ParticipationsQueryDto,
  ): Promise<ParticipationListDto> {
    const event = await this.prisma.event.findUnique({
      where: { id: eventId },
      select: { id: true },
    });
    if (!event) throw eventNotFound();
    // Members and external people are sorted by one name, which only SQL can do.
    const filter = Prisma.sql`
      FROM event_participations p
      JOIN event_participation_roles r ON r.id = p.role_id
      LEFT JOIN members m ON m.id = p.member_id
      WHERE p.event_id = ${eventId}::uuid AND p.deleted_at IS NULL
      ${query.role ? Prisma.sql`AND r.code = ${query.role}` : Prisma.empty}
      ${
        query.search
          ? Prisma.sql`AND (coalesce(m.full_name, p.external_name) ILIKE ${likePattern(query.search)}
              OR p.external_email ILIKE ${likePattern(query.search)})`
          : Prisma.empty
      }`;
    const [ids, [{ total }]] = await Promise.all([
      this.prisma.$queryRaw<{ id: string }[]>`
        SELECT p.id ${filter}
        ORDER BY ${
          query.sort === 'newest'
            ? Prisma.sql`p.confirmed_at DESC, p.id`
            : Prisma.sql`lower(coalesce(m.full_name, p.external_name)), r.display_order, p.id`
        }
        LIMIT ${query.pageSize} OFFSET ${(query.page - 1) * query.pageSize}`,
      this.prisma.$queryRaw<
        [{ total: number }]
      >`SELECT count(*)::int AS total ${filter}`,
    ]);
    const rows = await this.prisma.eventParticipation.findMany({
      where: { id: { in: ids.map(({ id }) => id) } },
      include: LIVE_INCLUDE,
    });
    const byId = new Map(rows.map((row) => [row.id, row]));
    return {
      items: ids.flatMap(({ id }) => {
        const row = byId.get(id);
        if (!row) return [];
        return {
          id,
          memberId: row.memberId,
          name: nameOf(row),
          email: row.externalEmail,
          role: row.role,
          confirmedAt: row.confirmedAt.toISOString(),
        };
      }),
      total,
      page: query.page,
      pageSize: query.pageSize,
    };
  }

  /** EVT-20, EVT-23. One wrong or repeated person and nobody is added. */
  async add(
    principal: Principal,
    eventId: string,
    dto: AddParticipationsDto,
  ): Promise<ParticipationResultDto> {
    const memberIds = dto.people.flatMap(({ memberId }) => memberId ?? []);
    const live = await this.members.liveIds(memberIds);
    if (memberIds.some((id) => !live.has(id))) {
      throw invalidField('people', 'One of these members was removed.');
    }
    const people = dto.people.map(({ memberId, name, email }): Person =>
      memberId
        ? { memberId }
        : { externalName: name!, externalEmail: email ?? null },
    );
    return this.confirm(principal, eventId, dto.role, async () => people);
  }

  /** EVT-18. Whoever already has the role is left as they are, so it can be repeated safely. */
  confirmRegistrations(
    principal: Principal,
    eventId: string,
    { role, registrationIds }: ConfirmRegistrationsDto,
  ): Promise<ParticipationResultDto> {
    return this.confirm(
      principal,
      eventId,
      role,
      async (tx) => {
        const registrations = await tx.eventRegistration.findMany({
          where: {
            id: { in: registrationIds },
            eventId,
            status: 'REGISTERED',
          },
          select: { id: true, memberId: true, name: true, email: true },
          orderBy: { registeredAt: 'asc' },
        });
        if (registrations.length !== registrationIds.length) {
          throw invalidField(
            'registrationIds',
            'One of these registrations does not belong to this event.',
          );
        }
        return [...(await this.peopleOf(registrations)).values()];
      },
      true,
    );
  }

  async changeRole(
    principal: Principal,
    eventId: string,
    dto: ChangeParticipationRoleDto,
  ): Promise<void> {
    await this.inEvent(eventId, async (tx, event) => {
      const role = await findRole(tx, dto.role);
      const where = {
        id: { in: dto.participationIds },
        eventId,
        deletedAt: null,
      };
      const rows = await tx.eventParticipation.findMany({
        where,
        include: LIVE_INCLUDE,
      });
      if (rows.length !== dto.participationIds.length) throw notThere();
      const changing = rows.filter((row) => row.role.code !== role.code);
      if (changing.length === 0) return;
      await tx.eventParticipation.updateMany({
        where: { id: { in: changing.map(({ id }) => id) } },
        data: { roleId: role.id },
      });
      await this.changes.record(tx, principal, AuditAction.UPDATE, event, {
        before: { participants: changing.map(label) },
        after: {
          participants: changing.map((row) => label({ ...row, role })),
        },
      });
    });
  }

  /** Corrects a wrong confirmation. The row stays, out of sight (ADR 0025 §2). */
  async remove(
    principal: Principal,
    eventId: string,
    id: string,
  ): Promise<void> {
    await this.inEvent(eventId, async (tx, event) => {
      const row = await tx.eventParticipation.findFirst({
        where: { id, eventId, deletedAt: null },
        include: LIVE_INCLUDE,
      });
      if (!row) throw notThere();
      await tx.eventParticipation.update({
        where: { id },
        data: { deletedAt: this.clock.now() },
      });
      await this.changes.record(tx, principal, AuditAction.UPDATE, event, {
        before: { participants: [label(row)] },
        after: { participants: [] },
      });
    });
  }

  /** The roles each registration already led to, by registration id. */
  async rolesByRegistration(
    eventId: string,
    registrations: readonly RegisteredPerson[],
  ): Promise<Map<string, string[]>> {
    if (registrations.length === 0) return new Map();
    const people = await this.peopleOf(registrations);
    const rows = await this.prisma.eventParticipation.findMany({
      where: {
        eventId,
        deletedAt: null,
        OR: [
          {
            memberId: {
              in: [...people.values()].flatMap((one) =>
                'memberId' in one ? one.memberId : [],
              ),
            },
          },
          {
            externalEmail: {
              in: registrations.map(({ email }) => email),
              mode: 'insensitive',
            },
          },
        ],
      },
      include: LIVE_INCLUDE,
      orderBy: { role: { displayOrder: 'asc' } },
    });
    const roles = new Map<string, string[]>();
    for (const row of rows) {
      const key = personKey(row);
      if (key) roles.set(key, [...(roles.get(key) ?? []), row.role.name]);
    }
    return new Map(
      [...people].map(([id, person]) => [
        id,
        roles.get(personKey(person) ?? '') ?? [],
      ]),
    );
  }

  /**
   * A registration belongs to a member when they were signed in, or when its address is the one in
   * their record: many members register without signing in, and their journey should not miss it.
   */
  private async peopleOf(
    registrations: readonly RegisteredPerson[],
  ): Promise<Map<string, Person>> {
    const byEmail = await this.members.idsByEmails(
      registrations.flatMap(({ memberId, email }) => (memberId ? [] : email)),
    );
    return new Map(
      registrations.map(({ id, memberId, name, email }) => {
        const member = memberId ?? byEmail.get(email.toLowerCase());
        return [
          id,
          member
            ? { memberId: member }
            : { externalName: name, externalEmail: email },
        ];
      }),
    );
  }

  private confirm(
    principal: Principal,
    eventId: string,
    roleCode: string,
    findPeople: (tx: Tx) => Promise<Person[]>,
    skipExisting = false,
  ): Promise<ParticipationResultDto> {
    return this.inEvent(eventId, async (tx, event) => {
      const role = await findRole(tx, roleCode);
      const people = await findPeople(tx);
      const existing = new Set(
        (
          await tx.eventParticipation.findMany({
            where: { eventId, roleId: role.id, deletedAt: null },
            select: { memberId: true, externalEmail: true },
          })
        ).map(personKey),
      );
      const fresh: Person[] = [];
      for (const person of people) {
        const key = personKey(person);
        if (key && existing.has(key)) {
          if (skipExisting) continue;
          throw new ParticipationExistsException();
        }
        if (key) existing.add(key);
        fresh.push(person);
      }
      if (fresh.length > 0) {
        const rows = await tx.eventParticipation.createManyAndReturn({
          data: fresh.map((person) => ({
            ...person,
            eventId,
            roleId: role.id,
            confirmedBy: principal.userId,
            confirmedAt: this.clock.now(),
          })),
          include: LIVE_INCLUDE,
        });
        await this.changes.record(tx, principal, AuditAction.UPDATE, event, {
          before: { participants: [] },
          after: { participants: rows.map(label) },
        });
      }
      return { added: fresh.length, skipped: people.length - fresh.length };
    });
  }

  /** Works on a live event while holding its row; the database's own rule is the last word. */
  private async inEvent<T>(
    eventId: string,
    work: (tx: Tx, event: { id: string; title: string }) => Promise<T>,
  ): Promise<T> {
    try {
      return await this.changes.transaction(async (tx) => {
        const event = await this.changes.lock(tx, eventId);
        if (event.deletedAt) throw eventNotFound();
        return work(tx, event);
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ParticipationExistsException();
      }
      throw error;
    }
  }
}

interface RegisteredPerson {
  id: string;
  memberId: string | null;
  name: string;
  email: string;
}

const notThere = () =>
  new NotFoundException('One of these participants was already removed.');

async function findRole(
  tx: Tx,
  code: string,
): Promise<ParticipationRoleDto & { id: string }> {
  const role = await tx.eventParticipationRole.findFirst({
    where: { code, isActive: true },
    select: { id: true, code: true, name: true },
  });
  if (!role) throw invalidField('role', 'Choose a role.');
  return role;
}

/** Null for an external person without an address: two people can share a name. */
function personKey(
  person: Partial<{ memberId: string | null; externalEmail: string | null }>,
): string | null {
  return person.memberId ?? person.externalEmail?.toLowerCase() ?? null;
}

const nameOf = (row: Pick<Row, 'member' | 'externalName'>) =>
  row.member?.fullName ?? row.externalName ?? '';

const label = (row: Pick<Row, 'member' | 'externalName' | 'role'>) =>
  `${nameOf(row)} (${row.role.name})`;

const likePattern = (text: string) => `%${text.replace(/[\\%_]/g, '\\$&')}%`;
