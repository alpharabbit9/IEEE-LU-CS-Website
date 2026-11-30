import { describe, expect, it } from '@jest/globals';
import { ROLES } from '../../prisma/seed.js';
import { ADMIN_ROLES, CHAPTER_WIDE_ROLES, RoleCode } from './role-codes.js';

// The code vocabulary and the seeded role rows must never drift apart (ADR 0005 §6).
describe('RoleCode', () => {
  it('matches the seeded roles exactly', () => {
    expect(Object.values(RoleCode).sort()).toEqual(
      ROLES.map((role) => role.code).sort(),
    );
  });

  it('treats only Executive and Super Admin as chapter-wide (prd.md §3.4)', () => {
    expect([...CHAPTER_WIDE_ROLES].sort()).toEqual([
      'EXECUTIVE_ADMIN',
      'SUPER_ADMIN',
    ]);
  });

  it('counts every role except MEMBER as administrative', () => {
    expect([...ADMIN_ROLES].sort()).toEqual([
      'DEPARTMENT_ADMIN',
      'EXECUTIVE_ADMIN',
      'SUPER_ADMIN',
    ]);
  });
});
