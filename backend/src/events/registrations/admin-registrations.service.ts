import { Injectable } from '@nestjs/common';
import type { Principal } from '../../auth/principal.js';
import { Clock } from '../../common/clock.js';
import { PrismaService } from '../../common/database/prisma.service.js';
import type {
  EventRegistration,
  Prisma,
} from '../../generated/prisma/client.js';
import type { AdminEventDto } from '../dto/event.dto.js';
import { EventChangesService } from '../event-changes.service.js';
import { toAdminDto } from '../event-record.js';
import { invalidField } from '../../common/errors/app-exceptions.js';
import { eventNotFound } from '../events.errors.js';
import { ParticipationsService } from '../participations/participations.service.js';
import { ALWAYS_REQUIRED } from './registration-fields.js';
import { registrationDeadline } from './registration-state.js';
import type {
  RegistrationListDto,
  RegistrationRowDto,
  RegistrationSettingsDto,
  RegistrationsQueryDto,
} from './registration.dto.js';
import { registrationsCsv } from './registrations-csv.js';

const ORDER_BY = {
  newest: [{ registeredAt: 'desc' }, { id: 'desc' }],
  oldest: [{ registeredAt: 'asc' }, { id: 'asc' }],
  name: [{ name: 'asc' }, { id: 'asc' }],
} satisfies Record<string, Prisma.EventRegistrationOrderByWithRelationInput[]>;

/** Configuring registration and reading who registered (EVT-13, EVT-14, EVT-17). */
@Injectable()
export class AdminRegistrationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly changes: EventChangesService,
    private readonly participations: ParticipationsService,
    private readonly clock: Clock,
  ) {}

  /** A capacity below the number already registered is allowed: it only stops further ones. */
  async configure(
    principal: Principal,
    id: string,
    dto: RegistrationSettingsDto,
  ): Promise<AdminEventDto> {
    const row = await this.changes.change(principal, id, async (tx, event) => {
      const dates = {
        registrationOpenAt: dto.openAt ? new Date(dto.openAt) : null,
        registrationCloseAt: dto.closeAt ? new Date(dto.closeAt) : null,
      };
      const { registrationOpenAt, registrationCloseAt } = dates;
      if (registrationCloseAt && registrationCloseAt > event.endAt) {
        throw invalidField(
          'closeAt',
          'Registration must close before the event ends.',
        );
      }
      if (
        registrationOpenAt &&
        registrationOpenAt >= registrationDeadline({ ...event, ...dates })
      ) {
        throw invalidField(
          'openAt',
          registrationCloseAt
            ? 'Registration must open before it closes.'
            : 'Registration must open before the event starts.',
        );
      }
      await tx.event.update({
        where: { id },
        data: {
          ...dates,
          registrationEnabled: dto.isEnabled,
          capacity: dto.capacity,
        },
      });
      const fields = dto.fields.filter(
        ({ key }) => !ALWAYS_REQUIRED.includes(key),
      );
      await tx.eventRegistrationField.deleteMany({ where: { eventId: id } });
      await tx.eventRegistrationField.createMany({
        data: fields.map(({ key, isEnabled, isRequired }, displayOrder) => ({
          eventId: id,
          fieldKey: key,
          isEnabled,
          isRequired: isEnabled && isRequired,
          displayOrder,
        })),
      });
    });
    return toAdminDto(row, this.clock.now());
  }

  async list(
    eventId: string,
    query: RegistrationsQueryDto,
  ): Promise<RegistrationListDto> {
    await this.findEvent(eventId);
    const contains = { contains: query.search, mode: 'insensitive' } as const;
    const where: Prisma.EventRegistrationWhereInput = {
      eventId,
      status: 'REGISTERED',
      ...(query.who && {
        memberId: query.who === 'member' ? { not: null } : null,
      }),
      ...(query.search && {
        OR: [{ name: contains }, { email: contains }, { studentId: contains }],
      }),
    };
    const [rows, total] = await Promise.all([
      this.prisma.eventRegistration.findMany({
        where,
        orderBy: ORDER_BY[query.sort],
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
      }),
      this.prisma.eventRegistration.count({ where }),
    ]);
    const confirmed = await this.participations.rolesByRegistration(
      eventId,
      rows,
    );
    return {
      items: rows.map((row) => toRow(row, confirmed.get(row.id))),
      total,
      page: query.page,
      pageSize: query.pageSize,
    };
  }

  /** Everyone registered, first come first. The size is bounded by the people of one event. */
  async export(eventId: string): Promise<{ fileName: string; csv: string }> {
    const { slug } = await this.findEvent(eventId);
    const rows = await this.prisma.eventRegistration.findMany({
      where: { eventId, status: 'REGISTERED' },
      orderBy: ORDER_BY.oldest,
    });
    return {
      fileName: `${slug}-registrations.csv`,
      csv: registrationsCsv(rows.map((row) => toRow(row))),
    };
  }

  private async findEvent(id: string): Promise<{ slug: string }> {
    const event = await this.prisma.event.findUnique({
      where: { id },
      select: { slug: true },
    });
    if (!event) throw eventNotFound();
    return event;
  }
}

function toRow(
  row: EventRegistration,
  confirmedRoles: string[] = [],
): RegistrationRowDto {
  return {
    id: row.id,
    memberId: row.memberId,
    name: row.name,
    email: row.email,
    studentId: row.studentId,
    department: row.department,
    batch: row.batch,
    phone: row.phone,
    registeredAt: row.registeredAt.toISOString(),
    confirmedRoles,
  };
}
