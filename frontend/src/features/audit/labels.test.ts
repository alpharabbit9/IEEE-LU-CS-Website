import {
  describeChange,
  describeEntry,
  fieldLabel,
  humanize,
  valueText,
  viaLabel,
} from './labels';
import type { AuditEntry } from './types';

const entry = (overrides: Partial<AuditEntry>): AuditEntry => ({
  id: 'e1',
  createdAt: '2026-11-30T10:00:00.000Z',
  action: 'UPDATE',
  entityType: 'member',
  actor: { kind: 'MEMBER', name: 'Sam Super' },
  subject: { name: 'Tara Target' },
  via: null,
  changes: [],
  ...overrides,
});

describe('describeEntry (ADM-01)', () => {
  it('describes a role assignment with the role’s name', () => {
    expect(
      describeEntry(
        entry({
          action: 'ROLE_ASSIGN',
          entityType: 'user_role',
          changes: [
            {
              field: 'role',
              before: null,
              after: 'EXECUTIVE_ADMIN',
              redacted: false,
            },
          ],
        }),
      ),
    ).toBe('Gave Tara Target the Executive Admin role');
  });

  it('describes a role removal', () => {
    expect(
      describeEntry(
        entry({
          action: 'ROLE_REMOVE',
          entityType: 'user_role',
          changes: [
            {
              field: 'role',
              before: 'SUPER_ADMIN',
              after: null,
              redacted: false,
            },
          ],
        }),
      ),
    ).toBe('Removed the Super Admin role from Tara Target');
  });

  it('describes section changes and new members', () => {
    expect(describeEntry(entry({ entityType: 'admin_scopes' }))).toBe(
      'Changed the sections Tara Target manages',
    );
    expect(describeEntry(entry({ action: 'CREATE' }))).toBe(
      'Added Tara Target as a member',
    );
  });

  it('falls back to a readable sentence for other actions and unknown codes', () => {
    expect(describeEntry(entry({}))).toBe(
      'Changed the member record of Tara Target',
    );
    expect(
      describeEntry(
        entry({
          action: 'ARCHIVE_THING',
          entityType: 'gallery',
          subject: null,
        }),
      ),
    ).toBe('Archive thing a record');
  });
});

describe('describeChange', () => {
  it('writes before → after in words', () => {
    expect(
      describeChange({
        field: 'scopes',
        before: 'GALLERY',
        after: 'GALLERY, EVENTS',
        redacted: false,
      }),
    ).toEqual({ label: 'Sections', text: 'Gallery → Gallery, Events' });
  });

  it('never shows a redacted value', () => {
    expect(
      describeChange({
        field: 'email',
        before: null,
        after: null,
        redacted: true,
      }),
    ).toEqual({ label: 'Email', text: 'changed (hidden for privacy)' });
  });

  it('says "not set" for a missing side', () => {
    expect(
      describeChange({
        field: 'bio',
        before: null,
        after: 'Hello',
        redacted: false,
      }).text,
    ).toBe('not set → Hello');
  });
});

describe('labels', () => {
  it('humanizes codes and keys', () => {
    expect(humanize('fullName')).toBe('Full name');
    expect(humanize('supabase-project-switch')).toBe('Supabase project switch');
    expect(fieldLabel('slug')).toBe('Profile address');
    expect(fieldLabel('someNewField')).toBe('Some new field');
    expect(viaLabel('admin-invite')).toBe('Admin invitation');
  });

  it('turns role and section codes into words but leaves free text alone', () => {
    expect(valueText('SUPER_ADMIN')).toBe('Super Admin');
    expect(valueText('ACTIVE')).toBe('Active');
    expect(valueText('Ada Lovelace')).toBe('Ada Lovelace');
  });
});
