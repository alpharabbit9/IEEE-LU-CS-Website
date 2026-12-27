import { BadRequestException, Injectable } from '@nestjs/common';
import type { Principal } from '../../auth/principal.js';
import { isFromBot } from '../../common/bot-check/bot-check.js';
import { Clock } from '../../common/clock.js';
import { PrismaService } from '../../common/database/prisma.service.js';
import { Prisma } from '../../generated/prisma/client.js';
import { EmailService } from '../../notifications/email/email.service.js';
import { registrationConfirmedEmail } from '../../notifications/email/registration.template.js';
import {
  AlreadyRegisteredException,
  EventCapacityReachedException,
  eventNotFound,
  RegistrationNotOpenException,
  registrationNotFound,
} from '../events.errors.js';
import { PUBLISHED } from '../public/public-events.service.js';
import { registrationFields } from './registration-fields.js';
import {
  deriveRegistrationStatus,
  REGISTRATION_SELECT,
  type RegistrationRow,
  toPublicRegistration,
} from './registration-state.js';
import type {
  CreateRegistrationDto,
  PublicRegistrationDto,
} from './registration.dto.js';

/** Registering for an event (EVT-11..16). It never creates a participation (EVT-18). */
@Injectable()
export class RegistrationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly email: EmailService,
    private readonly clock: Clock,
  ) {}

  async state(slug: string): Promise<PublicRegistrationDto> {
    const row = await this.prisma.event.findFirst({
      where: { slug, ...PUBLISHED },
      select: REGISTRATION_SELECT,
    });
    if (!row) throw eventNotFound();
    const state = toPublicRegistration(row, this.clock.now());
    if (!state) throw registrationNotFound();
    return state;
  }

  /** @param principal the signed-in member, if any; the body can never name one. */
  async register(
    slug: string,
    dto: CreateRegistrationDto,
    principal: Principal | undefined,
  ): Promise<void> {
    if (isFromBot(dto)) return;
    const { id, event } = await this.store(slug, dto, principal?.memberId);
    // On its own: a slow email provider must not keep the visitor waiting, nor undo the registration.
    void this.email.trySend(
      { to: dto.email, ...registrationConfirmedEmail(event) },
      { eventRegistrationId: id },
    );
  }

  private async store(
    slug: string,
    dto: CreateRegistrationDto,
    memberId: string | undefined,
  ) {
    try {
      return await this.prisma.$transaction(async (tx) => {
        // Registrations for one event take turns here, so the count below cannot be outdated when
        // the row is written: capacity holds however many people press the button together (EVT-14).
        await tx.$queryRaw`SELECT id FROM events WHERE slug = ${slug} FOR UPDATE`;
        const event = await tx.event.findFirst({
          where: { slug, ...PUBLISHED },
          select: {
            ...REGISTRATION_SELECT,
            id: true,
            title: true,
            venue: true,
            isOnline: true,
          },
        });
        if (!event) throw eventNotFound();
        const now = this.clock.now();
        assertOpen(event, now);
        const { id } = await tx.eventRegistration.create({
          data: {
            eventId: event.id,
            memberId: memberId ?? null,
            ...submittedValues(event, dto),
            registeredAt: now,
          },
          select: { id: true },
        });
        return { id, event };
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new AlreadyRegisteredException();
      }
      throw error;
    }
  }
}

function assertOpen(event: RegistrationRow, now: Date): void {
  const count = event._count.registrations;
  switch (deriveRegistrationStatus(now, event, count)) {
    case 'OPEN':
      return;
    case 'FULL':
      throw new EventCapacityReachedException();
    case null:
      throw registrationNotFound();
    default:
      throw new RegistrationNotOpenException();
  }
}

/** Only what this event asks for: a value for a switched-off field is not kept. */
function submittedValues(event: RegistrationRow, dto: CreateRegistrationDto) {
  const fields = registrationFields(event.registrationFields);
  const missing = fields.filter(
    ({ key, isRequired }) => isRequired && !dto[key],
  );
  if (missing.length > 0) {
    throw new BadRequestException({
      message: 'Validation failed',
      details: missing.map(({ key }) => ({
        field: key,
        messages: ['This is required.'],
      })),
    });
  }
  const asked = (key: 'studentId' | 'department' | 'batch' | 'phone') =>
    fields.some((field) => field.key === key && field.isEnabled)
      ? (dto[key] ?? null)
      : null;
  return {
    name: dto.name,
    email: dto.email,
    studentId: asked('studentId'),
    department: asked('department'),
    batch: asked('batch'),
    phone: asked('phone'),
  };
}
