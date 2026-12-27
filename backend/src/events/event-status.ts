import type { Prisma } from '../generated/prisma/client.js';

export const EVENT_STATUSES = ['UPCOMING', 'ONGOING', 'COMPLETED'] as const;
export type EventStatus = (typeof EVENT_STATUSES)[number];

/** Where an event is in its life (EVT-05). Derived on every read, never stored (RD-17). */
export function deriveEventStatus(
  now: Date,
  { startAt, endAt }: { startAt: Date; endAt: Date },
): EventStatus {
  if (now < startAt) return 'UPCOMING';
  return now <= endAt ? 'ONGOING' : 'COMPLETED';
}

/** The same rule as a database filter. */
export function whereEventStatus(
  now: Date,
  status: EventStatus,
): Prisma.EventWhereInput {
  switch (status) {
    case 'UPCOMING':
      return { startAt: { gt: now } };
    case 'ONGOING':
      return { startAt: { lte: now }, endAt: { gte: now } };
    case 'COMPLETED':
      return { endAt: { lt: now } };
  }
}
