import { describe, expect, it, jest } from '@jest/globals';
import type { PrismaService } from '../database/prisma.service.js';
import { HealthService } from './health.service.js';

function createService(
  queryRaw: jest.Mock<() => Promise<unknown>>,
): HealthService {
  return new HealthService({ $queryRaw: queryRaw } as unknown as PrismaService);
}

describe('HealthService', () => {
  it('reports the database as up when the ping succeeds', async () => {
    const result = await createService(
      jest.fn(() => Promise.resolve([{ '?column?': 1 }])),
    ).check();

    expect(result).toMatchObject({ status: 'ok', db: 'up' });
    expect(Number.isNaN(Date.parse(result.timestamp))).toBe(false);
  });

  it('reports the database as down, without throwing, when the ping fails', async () => {
    const result = await createService(
      jest.fn(() => Promise.reject(new Error('ECONNREFUSED'))),
    ).check();

    expect(result).toMatchObject({ status: 'error', db: 'down' });
  });
});
