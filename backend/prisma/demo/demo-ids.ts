import type { Prisma } from '../../src/generated/prisma/client.js';

export type Tx = Prisma.TransactionClient;

const KINDS = {
  member: 1,
  partner: 2,
  event: 3,
  session: 4,
  position: 5,
  achievement: 6,
  submission: 7,
  certificate: 8,
  post: 9,
  project: 10,
  publication: 11,
  album: 12,
  photo: 13,
  history: 14,
  application: 15,
  message: 16,
  registration: 17,
  notification: 18,
} as const;

/**
 * Every demo row has a fixed, recognisable id, so removing the demo data deletes exactly these rows
 * and can never touch a real one.
 */
export function demoId(kind: keyof typeof KINDS, number: number): string {
  // The kind is one hexadecimal digit; the group before it tells the first sixteen from the rest.
  const group = KINDS[kind] < 16 ? '4000' : '4001';
  const digit = (KINDS[kind] % 16).toString(16);
  return `de300000-0000-${group}-8000-${digit}${String(number).padStart(11, '0')}`;
}

/** Stands in for the admin who would have created a record. No account has this id. */
export const DEMO_ACTOR = 'de300000-0000-4000-8000-000000000000';

export const DEMO_ASSETS = '/assets/demo';
