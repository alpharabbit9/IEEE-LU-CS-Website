import { adminRolesOf, withArticle } from './roles';
import { assignRoleSchema, inviteAdminSchema, roleRequest } from './schemas';

describe('admin-account forms', () => {
  const invite = {
    fullName: ' Nora New ',
    email: ' nora@example.org ',
    roleCode: 'DEPARTMENT_ADMIN',
    scopes: ['GALLERY'],
  };

  it('accepts a Department Admin with a section and trims the text', () => {
    expect(inviteAdminSchema.parse(invite)).toEqual({
      ...invite,
      fullName: 'Nora New',
      email: 'nora@example.org',
    });
  });

  it('requires a section only for a Department Admin', () => {
    const missing = assignRoleSchema.safeParse({
      roleCode: 'DEPARTMENT_ADMIN',
      scopes: [],
    });
    expect(missing.success).toBe(false);
    expect(missing.error?.issues[0]).toMatchObject({ path: ['scopes'] });
    expect(
      assignRoleSchema.safeParse({ roleCode: 'SUPER_ADMIN', scopes: [] })
        .success,
    ).toBe(true);
  });

  it('refuses MEMBER, which is not managed here', () => {
    expect(
      assignRoleSchema.safeParse({ roleCode: 'MEMBER', scopes: [] }).success,
    ).toBe(false);
  });

  it('sends sections only with the Department Admin role', () => {
    expect(
      roleRequest({ roleCode: 'EXECUTIVE_ADMIN', scopes: ['EVENTS'] }),
    ).toEqual({ roleCode: 'EXECUTIVE_ADMIN' });
    expect(
      roleRequest({ roleCode: 'DEPARTMENT_ADMIN', scopes: ['EVENTS'] }),
    ).toEqual({ roleCode: 'DEPARTMENT_ADMIN', scopes: ['EVENTS'] });
  });

  it('orders admin roles for display and words them naturally', () => {
    expect(adminRolesOf(['SUPER_ADMIN', 'MEMBER', 'DEPARTMENT_ADMIN'])).toEqual(
      ['DEPARTMENT_ADMIN', 'SUPER_ADMIN'],
    );
    expect(withArticle('Executive Admin')).toBe('an Executive Admin');
    expect(withArticle('Super Admin')).toBe('a Super Admin');
  });
});
