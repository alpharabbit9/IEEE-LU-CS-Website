import { describe, expect, it } from '@jest/globals';
import {
  DepartmentAdminScopeRequiredException,
  ScopesRequireDepartmentAdminException,
} from './access-control.errors.js';
import { assertScopesFitRole } from './admin-role-rules.js';

describe('assertScopesFitRole', () => {
  it('requires at least one section for a Department Admin', () => {
    expect(() => assertScopesFitRole('DEPARTMENT_ADMIN', [])).toThrow(
      DepartmentAdminScopeRequiredException,
    );
    expect(() =>
      assertScopesFitRole('DEPARTMENT_ADMIN', ['GALLERY']),
    ).not.toThrow();
  });

  it.each(['EXECUTIVE_ADMIN', 'SUPER_ADMIN'])(
    'refuses sections for the chapter-wide %s role',
    (role) => {
      expect(() => assertScopesFitRole(role, ['EVENTS'])).toThrow(
        ScopesRequireDepartmentAdminException,
      );
      expect(() => assertScopesFitRole(role, [])).not.toThrow();
    },
  );
});
