import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactElement } from 'react';
import { ToastProvider } from '@/components/ui/toast';
import { refreshPublicSite } from '@/features/settings/actions/refresh-public-site';
import { ApiError } from '@/lib/api/api-error';
import { browserApi } from '@/lib/api/browser-client';
import { ParticipantsPanel } from './components/admin/participants-panel';
import { RegistrationsView } from './components/admin/registrations-view';
import { EventParticipants } from './components/public/event-participants';
import type { AdminEvent, ParticipationRow, RegistrationRow } from './types';

jest.mock('@/lib/api/browser-client', () => ({
  browserApi: jest.fn(),
  PROXY_PREFIX: '/api/proxy/v1',
}));
jest.mock('@/features/settings/actions/refresh-public-site', () => ({
  refreshPublicSite: jest.fn(),
}));
const api = jest.mocked(browserApi);
jest.setTimeout(30_000);
// jsdom has no PointerEvent, which Base UI's switch creates on a click.
window.PointerEvent ??= MouseEvent as typeof PointerEvent;

const ROLES = [
  { code: 'PARTICIPANT', name: 'Participant' },
  { code: 'VOLUNTEER', name: 'Volunteer' },
];
const EVENT = {
  id: 'e1',
  title: 'Rust night',
  showParticipants: false,
  registration: { registeredCount: 2, capacity: null, status: 'CLOSED' },
} as AdminEvent;
const row = (id: string, name: string): ParticipationRow => ({
  id,
  memberId: null,
  name,
  email: null,
  role: ROLES[0],
  confirmedAt: '2026-07-01T05:00:00.000Z',
});
const registration = (id: string, name: string): RegistrationRow => ({
  id,
  memberId: null,
  name,
  email: `${id}@example.org`,
  studentId: null,
  department: null,
  batch: null,
  phone: null,
  registeredAt: '2026-06-01T05:00:00.000Z',
  confirmedRoles: id === 'r2' ? ['Participant'] : [],
});

/** Reads answer from here; writes answer with `written`, or fail with it. */
function serve(written: unknown = null) {
  api.mockImplementation((path, options) => {
    if (options?.method && options.method !== 'GET') {
      return written instanceof Error
        ? Promise.reject(written)
        : (Promise.resolve(written) as never);
    }
    const page = (items: object[]) => ({
      items,
      total: items.length,
      page: 1,
      pageSize: 20,
    });
    return Promise.resolve(
      path.endsWith('/options')
        ? { partners: [], participationRoles: ROLES }
        : path.includes('/participations')
          ? page([row('p1', 'Ann'), row('p2', 'Bob')])
          : path.includes('/registrations')
            ? page([registration('r1', 'Ann'), registration('r2', 'Bob')])
            : EVENT,
    ) as never;
  });
}
const writes = () =>
  api.mock.calls.filter(([, options]) => options?.method !== undefined);
const show = (ui: ReactElement) =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <ToastProvider>{ui}</ToastProvider>
    </QueryClientProvider>,
  );
beforeEach(() => {
  jest.resetAllMocks();
  jest.mocked(refreshPublicSite).mockResolvedValue(undefined);
  serve();
});

it('confirms the selected registrations in one role (EVT-18)', async () => {
  serve({ added: 1, skipped: 1 });
  show(<RegistrationsView eventId="e1" canConfirm />);
  const user = userEvent.setup();
  const confirm = await screen.findByRole('button', {
    name: 'Confirm they took part',
  });
  expect(confirm).toBeDisabled();
  expect(screen.getByText('Not confirmed')).toBeInTheDocument();
  await user.click(screen.getByLabelText('Select everyone on this page'));
  expect(screen.getByText('2 selected')).toBeInTheDocument();
  await user.selectOptions(
    await screen.findByLabelText('Role at the event'),
    'Volunteer',
  );
  await user.click(confirm);
  await waitFor(() =>
    expect(writes()).toEqual([
      [
        '/admin/events/e1/participations/from-registrations',
        {
          method: 'POST',
          body: { role: 'VOLUNTEER', registrationIds: ['r1', 'r2'] },
        },
      ],
    ]),
  );
  expect(
    (await screen.findAllByText('1 person confirmed')).length,
  ).toBeGreaterThan(0);
});

it('offers no confirmation without the right to do it', async () => {
  show(<RegistrationsView eventId="e1" canConfirm={false} />);
  expect(await screen.findByText('r1@example.org')).toBeInTheDocument();
  expect(screen.queryAllByRole('checkbox')).toHaveLength(0);
});

it('adds guests together and keeps the list when it fails (EVT-23)', async () => {
  serve(
    new ApiError(409, {
      statusCode: 409,
      code: 'EVENT_PARTICIPATION_EXISTS',
      message: 'x',
    }),
  );
  show(<ParticipantsPanel event={EVENT} />);
  const user = userEvent.setup();
  await user.click(screen.getByRole('button', { name: 'Add people' }));
  const dialog = await screen.findByRole('dialog');
  const inside = within(dialog);
  await user.click(inside.getByRole('button', { name: 'Add to the event' }));
  expect(inside.getByText('Choose at least one person.')).toBeInTheDocument();
  await user.type(inside.getByLabelText('Guest name'), 'Dr. Guest');
  await user.type(
    inside.getByLabelText('Guest email (optional)'),
    'nope{Enter}',
  );
  expect(inside.getByText(/like name@example.org/)).toBeInTheDocument();
  await user.clear(inside.getByLabelText('Guest email (optional)'));
  await user.keyboard('{Enter}');
  await user.type(inside.getByLabelText('Guest name'), 'Second Guest{Enter}');
  await user.click(inside.getByRole('button', { name: 'Add 2 people' }));
  expect(
    await inside.findByText(/already has this role at the event/),
  ).toBeInTheDocument();
  expect(inside.getByText('Dr. Guest')).toBeInTheDocument();
  expect(writes()[0]).toEqual([
    '/admin/events/e1/participations',
    {
      method: 'POST',
      body: {
        role: 'PARTICIPANT',
        people: [
          { name: 'Dr. Guest', email: null },
          { name: 'Second Guest', email: null },
        ],
      },
    },
  ]);
});

it('changes roles, shows names and removes one after asking', async () => {
  show(<ParticipantsPanel event={EVENT} />);
  const user = userEvent.setup();
  await user.click(await screen.findByLabelText('Select Ann'));
  await user.selectOptions(
    screen.getByLabelText('Role at the event'),
    'Volunteer',
  );
  await user.click(screen.getByRole('button', { name: 'Change role' }));
  await waitFor(() => expect(writes()).toHaveLength(1));
  await user.click(
    screen.getByRole('switch', { name: 'Name them on the event page' }),
  );
  await waitFor(() => expect(writes()).toHaveLength(2));
  await user.click(
    await screen.findByRole('button', { name: 'Remove Bob, Participant' }),
  );
  expect(writes()).toHaveLength(2);
  await user.click(await screen.findByRole('button', { name: 'Remove' }));
  await waitFor(() => expect(writes()).toHaveLength(3));
  expect(writes().map(([path, options]) => [path, options?.body])).toEqual([
    [
      '/admin/events/e1/participations/role',
      { role: 'VOLUNTEER', participationIds: ['p1'] },
    ],
    ['/admin/events/e1', { showParticipants: true }],
    ['/admin/events/e1/participations/p2', undefined],
  ]);
});

it('names members publicly and only counts the others (EVT-12)', () => {
  render(
    <EventParticipants
      total={3}
      participants={[
        { slug: 'mina', fullName: 'Mina', photoUrl: null, roles: ROLES },
      ]}
    />,
  );
  expect(screen.getByRole('link', { name: /Mina/ })).toHaveAttribute(
    'href',
    '/members/mina',
  );
  expect(screen.getByText('Participant, Volunteer')).toBeInTheDocument();
  expect(screen.getByText('And 2 more people.')).toBeInTheDocument();
});
