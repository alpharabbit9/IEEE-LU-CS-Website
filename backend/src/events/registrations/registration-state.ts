import type { Prisma } from '../../generated/prisma/client.js';
import { registrationFields } from './registration-fields.js';
import type {
  AdminRegistrationDto,
  PublicRegistrationDto,
} from './registration.dto.js';

export const REGISTRATION_STATUSES = [
  'COMING_SOON',
  'OPEN',
  'CLOSED',
  'FULL',
] as const;
export type RegistrationStatus = (typeof REGISTRATION_STATUSES)[number];

interface RegistrationDates {
  startAt: Date;
  endAt: Date;
  registrationOpenAt: Date | null;
  registrationCloseAt: Date | null;
}

export interface RegistrationSettings extends RegistrationDates {
  registrationEnabled: boolean;
  /** Null = unlimited. */
  capacity: number | null;
}

/** Without a closing date registration ends when the event starts; never later than its end. */
export function registrationDeadline(event: RegistrationDates): Date {
  const closeAt = event.registrationCloseAt ?? event.startAt;
  return closeAt < event.endAt ? closeAt : event.endAt;
}

/**
 * EVT-11. Derived on every read, never stored (RD-17). Null: the event takes no registrations.
 * What is over stays closed, whatever its other settings say.
 */
export function deriveRegistrationStatus(
  now: Date,
  event: RegistrationSettings,
  registered: number,
): RegistrationStatus | null {
  if (!event.registrationEnabled) return null;
  if (now >= registrationDeadline(event)) return 'CLOSED';
  if (event.registrationOpenAt && now < event.registrationOpenAt) {
    return 'COMING_SOON';
  }
  if (event.capacity !== null && registered >= event.capacity) return 'FULL';
  return 'OPEN';
}

/** Everything the functions below need of an event. */
export const REGISTRATION_SELECT = {
  startAt: true,
  endAt: true,
  capacity: true,
  registrationEnabled: true,
  registrationOpenAt: true,
  registrationCloseAt: true,
  registrationFields: {
    select: { fieldKey: true, isEnabled: true, isRequired: true },
  },
  _count: {
    select: { registrations: { where: { status: 'REGISTERED' } } },
  },
} satisfies Prisma.EventSelect;

export type RegistrationRow = Prisma.EventGetPayload<{
  select: typeof REGISTRATION_SELECT;
}>;

export function toPublicRegistration(
  row: RegistrationRow,
  now: Date,
): PublicRegistrationDto | null {
  const registered = row._count.registrations;
  const status = deriveRegistrationStatus(now, row, registered);
  if (!status) return null;
  return {
    status,
    openAt: row.registrationOpenAt?.toISOString() ?? null,
    closeAt: registrationDeadline(row).toISOString(),
    capacity: row.capacity,
    placesLeft:
      row.capacity === null ? null : Math.max(0, row.capacity - registered),
    fields: registrationFields(row.registrationFields)
      .filter(({ isEnabled }) => isEnabled)
      .map(({ key, isRequired }) => ({ key, isRequired })),
  };
}

export function toAdminRegistration(
  row: RegistrationRow,
  now: Date,
): AdminRegistrationDto {
  const registered = row._count.registrations;
  return {
    isEnabled: row.registrationEnabled,
    openAt: row.registrationOpenAt?.toISOString() ?? null,
    closeAt: row.registrationCloseAt?.toISOString() ?? null,
    capacity: row.capacity,
    fields: registrationFields(row.registrationFields),
    status: deriveRegistrationStatus(now, row, registered),
    registeredCount: registered,
  };
}
