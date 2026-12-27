import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactElement } from 'react';
import { ApiError } from '@/lib/api/api-error';
import { browserApi } from '@/lib/api/browser-client';
import { MemberDetailView } from './components/admin/member-detail-view';
import { MembersView } from './components/admin/members-view';
import { NewMemberView } from './components/admin/new-member-view';
import { MyProfileView } from './components/me/my-profile-view';
import { MemberProfile } from './components/public/member-profile';
import { initials, placeText, yearsActive } from './member-text';
import { directoryHref, readDirectoryQuery } from './public-members';
import {
  memberSchema,
  statusSchema,
  toMemberInput,
  toMemberValues,
} from './schemas';
import type { AdminMember, MyProfile, PublicMember } from './types';

jest.mock('@/lib/api/browser-client', () => ({ browserApi: jest.fn() }));
jest.mock('@/lib/api/server-client', () => ({ apiRequest: jest.fn() }));
const push = jest.fn();
const refresh = jest.fn();
jest.mock('next/navigation', () => ({
  useRouter: () => ({ push, refresh }),
}));
const api = jest.mocked(browserApi);
jest.setTimeout(30_000);
// jsdom has no PointerEvent, which Base UI's switch creates on a click.
window.PointerEvent ??= MouseEvent as typeof PointerEvent;
beforeEach(() => jest.resetAllMocks());

const show = (ui: ReactElement) =>
  render(
    <QueryClientProvider client={new QueryClient()}>{ui}</QueryClientProvider>,
  );

const PUBLIC: PublicMember = {
  slug: 'ayesha-rahman',
  fullName: 'Ayesha Rahman',
  preferredName: null,
  photoUrl: null,
  department: 'CSE',
  batch: '54',
  university: null,
  bio: null,
  email: null,
  phone: null,
  links: [],
  membershipStatus: 'ACTIVE',
  joiningDate: '2023-02-01',
  alumniSince: null,
  ieeeMembershipStatus: null,
  ieeeCsMembershipStatus: null,
  positions: [],
  participations: [],
  achievements: [],
  certificates: [],
  journey: [],
};
const PRIVACY = {
  email: false,
  phone: false,
  batch: true,
  bio: true,
  links: true,
};
const MEMBER: AdminMember = {
  ...PUBLIC,
  membershipStatus: 'ACTIVE',
  id: 'm1',
  email: 'ayesha@example.org',
  studentId: null,
  ieeeId: null,
  section: null,
  privacy: PRIVACY,
  hasAccount: true,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  deletedAt: null,
  statusHistory: [
    {
      from: null,
      to: 'ACTIVE',
      changedAt: '2026-01-01T00:00:00.000Z',
      changedBy: 'Karim Ali',
      reason: null,
    },
  ],
};

describe('member text', () => {
  it('builds initials, place and years', () => {
    expect(initials('Md. Karim Uddin Ali')).toBe('MA');
    expect(initials('Ayesha')).toBe('A');
    expect(placeText('CSE', '54')).toBe('CSE, batch 54');
    expect(placeText(null, '54')).toBe('Batch 54');
    expect(placeText(null, null)).toBeNull();
    expect(
      yearsActive({ joiningDate: '2020-01-01', alumniSince: '2024-05-01' }),
    ).toBe('2020 to 2024');
    expect(yearsActive({ joiningDate: '2020-01-01', alumniSince: null })).toBe(
      'Since 2020',
    );
    expect(yearsActive({ joiningDate: null, alumniSince: null })).toBeNull();
  });

  it('keeps unset filters out of the address and ignores odd input', () => {
    expect(directoryHref({ search: 'a b', department: '', batch: '54' })).toBe(
      '/members?search=a+b&batch=54',
    );
    expect(directoryHref({})).toBe('/members');
    expect(readDirectoryQuery({ search: ['x', 'y'], batch: ' 54 ' })).toEqual({
      search: '',
      department: '',
      batch: '54',
      position: '',
      team: '',
      cursor: '',
    });
  });
});

describe('member schemas', () => {
  it('needs a date for alumni and a real address for links', () => {
    expect(
      statusSchema.safeParse({ status: 'ALUMNI', alumniSince: '', reason: '' })
        .success,
    ).toBe(false);
    const values = toMemberValues(MEMBER);
    expect(memberSchema.safeParse(values).success).toBe(true);
    for (const url of ['javascript:alert(1)', 'github.com/a', '']) {
      expect(
        memberSchema.safeParse({ ...values, links: [{ type: 'X', url }] })
          .success,
      ).toBe(false);
    }
  });

  it('sends null for empty fields and leaves a sign-in email alone', () => {
    const values = toMemberValues(MEMBER);
    expect(toMemberInput(values)).toMatchObject({
      email: 'ayesha@example.org',
      phone: null,
    });
    expect(toMemberInput(values, true)).not.toHaveProperty('email');
  });
});

describe('MemberProfile', () => {
  it('leaves out every part that has nothing to show', () => {
    show(<MemberProfile member={PUBLIC} />);
    expect(
      screen.getByRole('heading', { level: 1, name: 'Ayesha Rahman' }),
    ).toBeInTheDocument();
    expect(screen.getByText('IEEE CS Member')).toBeInTheDocument();
    expect(
      screen.queryByRole('heading', { name: 'About' }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('heading', { name: 'Get in touch' }),
    ).not.toBeInTheDocument();
  });

  it('marks alumni with their years and shows shared contact details', () => {
    show(
      <MemberProfile
        member={{
          ...PUBLIC,
          membershipStatus: 'ALUMNI',
          alumniSince: '2025-06-01',
          email: 'ayesha@example.org',
          links: [{ type: 'GITHUB', url: 'https://github.com/a' }],
        }}
      />,
    );
    expect(screen.getByText('Alumni')).toBeInTheDocument();
    expect(screen.getByText(/2023 to 2025/)).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'ayesha@example.org' }),
    ).toHaveAttribute('href', 'mailto:ayesha@example.org');
    expect(screen.getByRole('link', { name: /GitHub/ })).toHaveAttribute(
      'rel',
      expect.stringContaining('nofollow'),
    );
  });
});

describe('MembersView', () => {
  it('lists members and asks the API for a filtered list', async () => {
    api.mockImplementation(async (path) =>
      String(path).endsWith('/filters')
        ? { departments: ['CSE'], batches: ['54'] }
        : { items: [MEMBER], total: 1, page: 1, pageSize: 20 },
    );
    const user = userEvent.setup();
    show(<MembersView canManage={false} />);
    expect(
      await screen.findByRole('link', { name: 'Ayesha Rahman' }),
    ).toHaveAttribute('href', '/dashboard/members/m1');
    expect(
      screen.queryByRole('link', { name: 'Add a member' }),
    ).not.toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText('Status'), 'ALUMNI');
    await waitFor(() =>
      expect(api).toHaveBeenCalledWith(expect.stringMatching(/status=ALUMNI/)),
    );
  });
});

describe('NewMemberView', () => {
  it('asks for the alumni date before sending anything', async () => {
    api.mockResolvedValue({ ...MEMBER, id: 'new' });
    const user = userEvent.setup();
    show(<NewMemberView />);
    await user.type(screen.getByLabelText('Full name'), 'Ayesha Rahman');
    await user.selectOptions(screen.getByLabelText('Status'), 'ALUMNI');
    await user.click(screen.getByRole('button', { name: 'Add member' }));
    expect(
      await screen.findByText(/Enter the date they became/),
    ).toBeInTheDocument();
    expect(api).not.toHaveBeenCalled();

    await user.type(screen.getByLabelText('Alumni since'), '2025-06-01');
    await user.click(screen.getByRole('button', { name: 'Add member' }));
    await waitFor(() =>
      expect(push).toHaveBeenCalledWith('/dashboard/members/new'),
    );
    expect(api).toHaveBeenCalledWith('/admin/members', {
      method: 'POST',
      body: expect.objectContaining({
        fullName: 'Ayesha Rahman',
        status: 'ALUMNI',
        alumniSince: '2025-06-01',
      }),
    });
  });
});

describe('MemberDetailView', () => {
  it('explains why a member with an admin role cannot be removed', async () => {
    api.mockImplementation(async (_path, options) => {
      if (options?.method === 'DELETE') {
        throw new ApiError(409, {
          statusCode: 409,
          code: 'MEMBER_HAS_ADMIN_ROLE',
          message: 'x',
        });
      }
      return MEMBER;
    });
    const user = userEvent.setup();
    show(<MemberDetailView id="m1" canUpdate canManage />);
    await user.click(await screen.findByRole('button', { name: 'Remove' }));
    const dialog = screen.getByRole('alertdialog');
    await user.click(
      within(dialog).getByRole('button', { name: 'Remove member' }),
    );
    expect(await within(dialog).findByText(/admin role/)).toBeInTheDocument();
    expect(screen.getByLabelText('Email')).toHaveAttribute('readonly');
  });

  it('offers only a restore for a removed member', async () => {
    api.mockResolvedValue({ ...MEMBER, deletedAt: '2026-02-01T00:00:00.000Z' });
    show(<MemberDetailView id="m1" canUpdate canManage />);
    expect(
      await screen.findByRole('button', { name: 'Restore member' }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Save changes' }),
    ).not.toBeInTheDocument();
  });
});

describe('MyProfileView', () => {
  it('saves what the member may change, and nothing else', async () => {
    const profile: MyProfile = { ...MEMBER, hasPublicProfile: true };
    api.mockResolvedValue(profile);
    const user = userEvent.setup();
    show(<MyProfileView profile={profile} />);
    await user.click(screen.getByRole('switch', { name: 'Show email' }));
    await user.click(screen.getByRole('button', { name: 'Save profile' }));
    await waitFor(() => expect(refresh).toHaveBeenCalled());
    expect(api).toHaveBeenCalledWith('/me/profile', {
      method: 'PATCH',
      body: {
        preferredName: null,
        bio: null,
        links: [],
        privacy: { ...PRIVACY, email: true },
      },
    });
    expect(
      screen.getByRole('link', { name: 'Write to the chapter' }),
    ).toHaveAttribute('href', '/contact');
  });
});
