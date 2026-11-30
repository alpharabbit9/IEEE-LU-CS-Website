import { describe, expect, it } from '@jest/globals';
import { PERMISSIONS } from '../../prisma/seed.js';
import {
  ADMIN_MANAGE_PERMISSION,
  AUDIT_READ_PERMISSION,
  SETTINGS_MANAGE_PERMISSION,
} from './permission-codes.js';

const rolesOf = (code: string) =>
  PERMISSIONS.find((permission) => permission.code === code)?.roles;

// The guarded routes and the seeded permission rows must never drift apart (RD-10).
describe('permission codes', () => {
  it('seeds every code a route requires', () => {
    const seeded = PERMISSIONS.map(({ code }) => code);
    expect(seeded).toContain(ADMIN_MANAGE_PERMISSION);
    expect(seeded).toContain(AUDIT_READ_PERMISSION);
    expect(seeded).toContain(SETTINGS_MANAGE_PERMISSION);
  });

  it('grants admin.manage to the Super Admin only (prd.md §3.4)', () => {
    expect(rolesOf(ADMIN_MANAGE_PERMISSION)).toEqual(['SUPER_ADMIN']);
  });

  it('grants audit.read to Executive Admin and above (ADM-06)', () => {
    expect(rolesOf(AUDIT_READ_PERMISSION)).toEqual([
      'EXECUTIVE_ADMIN',
      'SUPER_ADMIN',
    ]);
  });

  it('grants settings.manage to the Super Admin only (prd.md §3.4, ADM-07)', () => {
    expect(rolesOf(SETTINGS_MANAGE_PERMISSION)).toEqual(['SUPER_ADMIN']);
  });
});
