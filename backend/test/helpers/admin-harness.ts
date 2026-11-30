import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { seedPermissions } from '../../prisma/seed.js';
import { PrismaService } from '../../src/common/database/prisma.service.js';
import {
  assertTestDatabase,
  MUTABLE_TABLES,
  type TestUser,
  truncateMutableTables,
} from './access-fixtures.js';
import { createTestApp } from './create-test-app.js';
import { type FakeSupabase, startFakeSupabase } from './fake-supabase.js';
import { createTokenFactory, type TokenFactory } from './token-factory.js';

export const SERVICE_ROLE_KEY = 'service-role-key-for-admin-tests';

type Method = 'get' | 'post' | 'put' | 'patch' | 'delete';

/**
 * The real app and test database, with Supabase Auth replaced by a local HTTP stand-in reached
 * through the real supabase-js client (plan.md Phase 06: "fake Supabase client").
 */
export interface AdminHarness {
  app: INestApplication;
  prisma: PrismaService;
  supabase: FakeSupabase;
  tokens: TokenFactory;
  /** Signs a token for `user`, so `call` can act as them. */
  signIn: (user: TestUser) => Promise<void>;
  /** A request as a signed-in `user`, or anonymously when `user` is null. */
  call: (
    user: TestUser | null,
    method: Method,
    path: string,
    body?: object,
  ) => request.Test;
}

export async function startAdminHarness(): Promise<AdminHarness> {
  const supabase = await startFakeSupabase();
  const tokens = await createTokenFactory(
    `${supabase.origin}/auth/v1`,
    'authenticated',
    'unused-shared-secret',
  );
  supabase.serveJwks(tokens.jwks);
  process.env.SUPABASE_URL = supabase.origin;
  process.env.SUPABASE_SERVICE_ROLE_KEY = SERVICE_ROLE_KEY;

  const app = await createTestApp();
  const prisma = app.get(PrismaService);
  await assertTestDatabase(prisma);
  // Other suites empty the permission tables; the real seed rows restore admin.manage → SUPER_ADMIN.
  // Only those rows: roles, statuses and domains are never emptied, and the full seed's concurrent
  // upserts open more cold connections to the remote test database than its timeout tolerates.
  await seedPermissions(prisma);

  const signed = new Map<string, string>();
  const signIn: AdminHarness['signIn'] = async (user) => {
    signed.set(user.userId, await tokens.asymmetric(user.userId));
  };
  const call: AdminHarness['call'] = (user, method, path, body) => {
    let pending = request(app.getHttpServer())[method](path);
    if (user) {
      const token = signed.get(user.userId);
      if (!token) throw new Error(`signIn() was not called for ${user.slug}.`);
      pending = pending.set('Authorization', `Bearer ${token}`);
    }
    return body === undefined ? pending : pending.send(body);
  };

  return { app, prisma, supabase, tokens, signIn, call };
}

/** The seeded permission rows (RD-10) survive; everything a test writes is emptied. */
const PER_TEST_TABLES = MUTABLE_TABLES.filter(
  (table) => table !== 'permissions' && table !== 'role_permissions',
);

export async function resetAdminHarness(harness: AdminHarness): Promise<void> {
  const tables = PER_TEST_TABLES.map((table) => `"${table}"`).join(', ');
  await harness.prisma.$executeRawUnsafe(`TRUNCATE TABLE ${tables} CASCADE`);
  harness.supabase.reset();
}

export async function stopAdminHarness(harness: AdminHarness): Promise<void> {
  await truncateMutableTables(harness.prisma);
  await harness.app.close();
  await harness.supabase.close();
}
