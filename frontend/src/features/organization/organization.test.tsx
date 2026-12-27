import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemberJourney } from '@/features/members/components/public/member-journey';
import { refreshPublicSite } from '@/features/settings/actions/refresh-public-site';
import { ApiError } from '@/lib/api/api-error';
import { browserApi } from '@/lib/api/browser-client';
import { CommitteeView } from './components/admin/committee-view';
import { CommitteePage } from './components/public/committee-page';
import type { AdminPosition, Organization } from './types';

jest.mock('@/lib/api/browser-client', () => ({ browserApi: jest.fn() }));
jest.mock('@/features/settings/actions/refresh-public-site', () => ({
  refreshPublicSite: jest.fn(),
}));
const api = jest.mocked(browserApi);
jest.setTimeout(30_000);
window.PointerEvent ??= MouseEvent as typeof PointerEvent;

const ORGANIZATION: Organization = {
  sessions: [
    {
      id: 's2',
      name: '2025-2026',
      startDate: '2025-07-01',
      endDate: '2026-06-30',
      isCurrent: true,
      positionCount: 1,
      openCount: 1,
    },
    {
      id: 's1',
      name: '2024-2025',
      startDate: '2024-07-01',
      endDate: '2025-06-30',
      isCurrent: false,
      positionCount: 0,
      openCount: 0,
    },
  ],
  teams: [
    { id: 't1', name: 'Media', isActive: true, positionCount: 0 },
    { id: 't2', name: 'Old team', isActive: false, positionCount: 1 },
  ],
  titles: [
    {
      id: 'p1',
      name: 'Chairperson',
      level: 1,
      isActive: true,
      positionCount: 1,
    },
    { id: 'p2', name: 'Treasurer', level: 2, isActive: true, positionCount: 0 },
  ],
};
const POSITION: AdminPosition = {
  id: 'x1',
  member: { id: 'm1', name: 'Ayesha Rahman' },
  title: { id: 'p1', name: 'Chairperson' },
  team: null,
  session: { id: 's2', name: '2025-2026' },
  startDate: '2025-07-01',
  endDate: null,
  description: null,
  responsibilities: null,
};

function serve(write: () => Promise<unknown> = () => Promise.resolve(null)) {
  api.mockImplementation((path, options) => {
    if (options?.method && options.method !== 'GET') return write() as never;
    if (path.includes('/member-options')) {
      return Promise.resolve([
        {
          id: 'm2',
          fullName: 'Karim Ali',
          department: null,
          batch: null,
          photoUrl: null,
        },
      ]) as never;
    }
    if (path.includes('/positions')) {
      return Promise.resolve({
        items: path.includes('s2') ? [POSITION] : [],
        total: 1,
        page: 1,
        pageSize: 100,
      }) as never;
    }
    return Promise.resolve(ORGANIZATION) as never;
  });
}
const writes = () =>
  api.mock.calls.filter(([, options]) => options?.method !== undefined);
const show = () =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <CommitteeView />
    </QueryClientProvider>,
  );

beforeEach(() => {
  jest.resetAllMocks();
  jest.mocked(refreshPublicSite).mockResolvedValue(undefined);
});

it('assigns a position to a member who was picked', async () => {
  serve();
  const user = userEvent.setup();
  show();
  await user.click(
    await screen.findByRole('button', { name: 'Assign a position' }),
  );
  const dialog = await screen.findByRole('dialog');
  await user.click(
    within(dialog).getByRole('button', { name: 'Assign position' }),
  );
  expect(await within(dialog).findByText('Choose a member.')).toBeVisible();
  expect(within(dialog).getByText('Choose a position.')).toBeVisible();
  expect(writes()).toHaveLength(0);
  // A team that is not in use cannot be chosen.
  expect(within(dialog).queryByText('Old team')).not.toBeInTheDocument();

  await user.type(within(dialog).getByLabelText('Member'), 'kar');
  await user.click(await within(dialog).findByText('Karim Ali'));
  await user.selectOptions(
    within(dialog).getByLabelText('Position'),
    'Treasurer',
  );
  await user.click(
    within(dialog).getByRole('button', { name: 'Assign position' }),
  );
  await waitFor(() => expect(writes()).toHaveLength(1));
  expect(writes()[0]).toEqual([
    '/admin/organization/positions',
    {
      method: 'POST',
      body: expect.objectContaining({
        memberId: 'm2',
        titleId: 'p2',
        teamId: null,
        sessionId: 's2',
        startDate: '2025-07-01',
        endDate: null,
      }),
    },
  ]);
  await waitFor(() =>
    expect(refreshPublicSite).toHaveBeenCalledWith('committee'),
  );
});

it('ends a position on a day and explains a refusal', async () => {
  serve(() =>
    Promise.reject(
      new ApiError(409, {
        statusCode: 409,
        code: 'POSITION_ALREADY_ENDED',
        message: 'x',
      }),
    ),
  );
  const user = userEvent.setup();
  show();
  await user.click(
    await screen.findByRole('button', {
      name: 'End position: Ayesha Rahman, Chairperson',
    }),
  );
  const dialog = await screen.findByRole('alertdialog');
  await user.click(
    within(dialog).getByRole('button', { name: 'End position' }),
  );
  expect(await within(dialog).findByText(/already ended/)).toBeVisible();
  expect(writes()[0][0]).toBe('/admin/organization/positions/x1/end');
});

it('offers deletion only for what no position uses', async () => {
  serve();
  const user = userEvent.setup();
  show();
  await user.click(await screen.findByRole('tab', { name: 'Position titles' }));
  expect(
    await screen.findByRole('button', { name: 'Delete Treasurer' }),
  ).toBeVisible();
  expect(
    screen.queryByRole('button', { name: 'Delete Chairperson' }),
  ).not.toBeInTheDocument();
  await user.click(
    screen.getByRole('button', { name: 'Move Chairperson down' }),
  );
  await waitFor(() =>
    expect(writes()[0]).toEqual([
      '/admin/organization/position-titles/p1/move',
      { method: 'POST', body: { direction: 'down' } },
    ]),
  );
});

it('shows a committee in rows, with links only to public profiles', () => {
  render(
    <CommitteePage
      committee={{
        session: '2024-2025',
        isCurrent: false,
        sessions: ['2025-2026', '2024-2025'],
        members: [
          {
            name: 'Ada',
            slug: 'ada',
            photoUrl: null,
            title: 'Chairperson',
            level: 1,
            team: null,
          },
          {
            name: 'Ben',
            slug: null,
            photoUrl: null,
            title: 'Treasurer',
            level: 2,
            team: 'Media',
          },
        ],
      }}
    />,
  );
  expect(
    screen.getByRole('heading', { level: 1, name: 'Committee 2024-2025' }),
  ).toBeVisible();
  expect(screen.getByRole('link', { name: '2024-2025' })).toHaveAttribute(
    'aria-current',
    'page',
  );
  expect(screen.getByRole('link', { name: /Ada/ })).toHaveAttribute(
    'href',
    '/members/ada',
  );
  expect(screen.queryByRole('link', { name: /Ben/ })).not.toBeInTheDocument();
});

it('tells the journey in order, skips unknown kinds and ends today or as alumni', () => {
  const entries = [
    {
      kind: 'POSITION',
      date: '2024-07-01',
      endDate: '2025-06-30',
      title: 'Treasurer',
      details: ['2024-2025'],
      eventSlug: null,
    },
    {
      kind: 'SOMETHING_NEW',
      date: '2024-08-01',
      endDate: null,
      title: 'Unknown thing',
      details: [],
      eventSlug: null,
    },
    {
      kind: 'PARTICIPATION',
      date: '2025-01-05',
      endDate: null,
      title: 'Rust night',
      details: ['Organizer'],
      eventSlug: 'rust-2025',
    },
  ];
  const { rerender } = render(
    <MemberJourney entries={entries} isAlumni={false} alumniSince={null} />,
  );
  const steps = screen.getAllByRole('listitem').map((li) => li.textContent);
  expect(steps).toHaveLength(3);
  expect(steps[0]).toContain('Treasurer');
  expect(steps[1]).toContain('Rust night');
  expect(steps[2]).toBe('Present');
  expect(screen.getByRole('link', { name: 'Rust night' })).toHaveAttribute(
    'href',
    '/events/rust-2025',
  );
  rerender(
    <MemberJourney entries={entries} isAlumni alumniSince="2026-03-01" />,
  );
  expect(screen.getByText('Alumni since 2026')).toBeVisible();
});
