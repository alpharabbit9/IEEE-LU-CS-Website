import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ApiError } from '@/lib/api/api-error';
import { browserApi } from '@/lib/api/browser-client';
import { ToastProvider } from '@/components/ui/toast';
import { RegistrationSettings } from './components/admin/registration-settings';
import { RegistrationsView } from './components/admin/registrations-view';
import { RegistrationBlock } from './components/public/registration-block';
import { RegistrationForm } from './components/public/registration-form';
import { EMPTY_REGISTRATION, registrationSchema } from './registration-form';
import type {
  AdminEvent,
  AdminRegistration,
  EventRights,
  PublicRegistration,
  RegistrationStatus,
} from './types';

jest.mock('@/lib/api/browser-client', () => ({
  browserApi: jest.fn(),
  PROXY_PREFIX: '/api/proxy/v1',
}));
jest.mock('@/features/settings/actions/refresh-public-site', () => ({
  refreshPublicSite: jest.fn().mockResolvedValue(undefined),
}));
const refresh = jest.fn();
jest.mock('next/navigation', () => ({ useRouter: () => ({ refresh }) }));
const api = jest.mocked(browserApi);
jest.setTimeout(30_000);
// jsdom has no PointerEvent, which Base UI's switch creates on a click.
window.PointerEvent ??= MouseEvent as typeof PointerEvent;
beforeEach(() => jest.resetAllMocks());

const OPEN: PublicRegistration = {
  status: 'OPEN',
  openAt: '2026-03-01T04:00:00.000Z',
  closeAt: '2026-03-10T04:00:00.000Z',
  capacity: 20,
  placesLeft: 5,
  fields: [
    { key: 'name', isRequired: true },
    { key: 'email', isRequired: true },
    { key: 'studentId', isRequired: true },
    { key: 'phone', isRequired: false },
  ],
};
const form = (
  registration: PublicRegistration = OPEN,
  prefill: Record<string, string> | null = null,
) => (
  <RegistrationForm
    slug="rust-2026"
    title="Rust night"
    registration={registration}
    prefill={prefill}
  />
);
const failure = (status: number, code: string) =>
  new ApiError(status, { statusCode: status, code, message: 'x' });

describe('registrationSchema (EVT-13)', () => {
  it('checks only what the event asks for', () => {
    const problems = (values: object) =>
      registrationSchema(OPEN.fields)
        .safeParse({ ...EMPTY_REGISTRATION, ...values })
        .error?.issues.map(({ path }) => path[0]) ?? [];
    expect(problems({})).toEqual(['name', 'email', 'studentId']);
    const good = { name: 'Ayesha', email: 'a@example.org', studentId: '01-2' };
    expect(problems(good)).toEqual([]);
    expect(problems({ ...good, phone: 'call me' })).toEqual(['phone']);
    // Not asked for, so never a reason to refuse.
    expect(problems({ ...good, batch: 'x'.repeat(99) })).toEqual([]);
  });
});

describe('RegistrationBlock (EVT-11)', () => {
  it.each<[RegistrationStatus, string, RegExp]>([
    ['COMING_SOON', 'Registration opens soon', /opens on 1 March 2026/],
    ['OPEN', 'Registration open', /Open until 10 March 2026/],
    ['FULL', 'All places taken', /Every place is taken/],
    ['CLOSED', 'Registration closed', /is over/],
  ])('says what %s means', (status, badge, text) => {
    render(
      <RegistrationBlock slug="rust-2026" registration={{ ...OPEN, status }} />,
    );
    expect(screen.getByText(badge)).toBeInTheDocument();
    expect(screen.getByText(text)).toBeInTheDocument();
    expect(screen.queryAllByRole('link', { name: 'Register' })).toHaveLength(
      status === 'OPEN' ? 1 : 0,
    );
  });
});

describe('RegistrationForm', () => {
  it('sends only what was asked and says where the confirmation goes', async () => {
    render(form());
    const user = userEvent.setup();
    expect(screen.queryByLabelText(/Batch/)).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Register' }));
    expect(await screen.findByText('Enter your name.')).toBeInTheDocument();
    expect(api).not.toHaveBeenCalled();

    await user.type(screen.getByLabelText('Full name'), 'Ayesha');
    await user.type(screen.getByLabelText('Email'), 'a@example.org');
    await user.type(screen.getByLabelText('Student or member ID'), '01-2');
    await user.click(screen.getByRole('button', { name: 'Register' }));
    expect(
      await screen.findByRole('heading', { name: 'You are registered' }),
    ).toHaveFocus();
    expect(screen.getByText('a@example.org')).toBeInTheDocument();
    expect(api).toHaveBeenCalledWith('/events/rust-2026/registrations', {
      method: 'POST',
      body: {
        name: 'Ayesha',
        email: 'a@example.org',
        studentId: '01-2',
        phone: '',
        extraInfo: '',
        elapsedMs: expect.any(Number),
      },
    });
  });

  it('starts from the profile of a signed-in member (EVT-15)', () => {
    render(form(OPEN, { name: 'Ayesha Rahman', email: 'a@example.org' }));
    expect(screen.getByLabelText('Full name')).toHaveValue('Ayesha Rahman');
    expect(screen.getByText(/Filled in from your profile/)).toBeInTheDocument();
  });

  it('reads the page again when the last place was just taken', async () => {
    api.mockRejectedValue(failure(409, 'EVENT_CAPACITY_REACHED'));
    const prefill = { name: 'Ayesha', email: 'a@example.org', studentId: '1' };
    const { rerender } = render(form(OPEN, prefill));
    await userEvent.click(screen.getByRole('button', { name: 'Register' }));
    expect(
      await screen.findByText('The last place was just taken.'),
    ).toBeInTheDocument();
    expect(refresh).toHaveBeenCalled();
    rerender(form({ ...OPEN, status: 'FULL', placesLeft: 0 }, prefill));
    expect(
      screen.getByRole('heading', { name: 'All places are taken' }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Register' })).toBeNull();
  });

  it('explains a second registration', async () => {
    api.mockRejectedValue(failure(409, 'EVENT_ALREADY_REGISTERED'));
    render(form(OPEN, { name: 'Ay', email: 'a@example.org', studentId: '1' }));
    await userEvent.click(screen.getByRole('button', { name: 'Register' }));
    expect(await screen.findByText(/already registered/)).toBeInTheDocument();
  });
});

const SAVED: AdminRegistration = {
  isEnabled: false,
  openAt: null,
  closeAt: null,
  capacity: null,
  fields: [
    { key: 'name', isEnabled: true, isRequired: true },
    { key: 'email', isEnabled: true, isRequired: true },
    { key: 'batch', isEnabled: true, isRequired: false },
  ],
  status: null,
  registeredCount: 0,
};
const event = (registration: AdminRegistration) =>
  ({ id: 'e1', title: 'Rust night', registration }) as AdminEvent;

describe('dashboard', () => {
  it('saves when, how many and what is asked', async () => {
    api.mockImplementation(
      (_path, options) =>
        Promise.resolve(
          event({ ...SAVED, ...(options?.body as AdminRegistration) }),
        ) as never,
    );
    render(
      <QueryClientProvider client={new QueryClient()}>
        <ToastProvider>
          <RegistrationSettings
            event={event(SAVED)}
            rights={{ canReadRegistrations: true } as EventRights}
          />
        </ToastProvider>
      </QueryClientProvider>,
    );
    const user = userEvent.setup();
    const save = screen.getByRole('button', {
      name: 'Save registration settings',
    });
    await user.click(
      screen.getByRole('switch', {
        name: 'People can register on the website',
      }),
    );
    await user.type(screen.getByLabelText('Opens'), '2026-03-02T10:00');
    await user.type(screen.getByLabelText('Closes'), '2026-03-01T10:00');
    await user.type(screen.getByLabelText('Number of places'), '0');
    await user.click(save);
    expect(
      await screen.findByText('It must open before it closes.'),
    ).toBeInTheDocument();
    expect(screen.getByText(/whole number of 1 or more/)).toBeInTheDocument();

    await user.clear(screen.getByLabelText('Opens'));
    await user.type(screen.getByLabelText('Number of places'), '{Backspace}40');
    await user.click(screen.getByLabelText('Batch must be answered'));
    await user.click(save);
    await waitFor(() => expect(api).toHaveBeenCalled());
    expect(api).toHaveBeenCalledWith('/admin/events/e1/registration', {
      method: 'PUT',
      body: {
        isEnabled: true,
        openAt: null,
        closeAt: '2026-03-01T10:00:00+06:00',
        capacity: 40,
        fields: [
          SAVED.fields[0],
          SAVED.fields[1],
          { key: 'batch', isEnabled: true, isRequired: true },
        ],
      },
    });
  });

  it('lists who registered and offers the file', async () => {
    api.mockImplementation(
      (path) =>
        Promise.resolve(
          path.includes('/registrations')
            ? {
                items: [
                  {
                    id: 'r1',
                    memberId: 'm1',
                    name: 'Ayesha',
                    email: 'a@example.org',
                    studentId: null,
                    department: 'CSE',
                    batch: null,
                    phone: null,
                    registeredAt: '2026-03-01T04:00:00.000Z',
                    confirmedRoles: [],
                  },
                ],
                total: 1,
                page: 1,
                pageSize: 20,
              }
            : event({
                ...SAVED,
                status: 'OPEN',
                capacity: 20,
                registeredCount: 1,
              }),
        ) as never,
    );
    render(
      <QueryClientProvider client={new QueryClient()}>
        <RegistrationsView eventId="e1" canConfirm />
      </QueryClientProvider>,
    );
    expect(await screen.findByText('a@example.org')).toBeInTheDocument();
    expect(await screen.findByText('1 of 20 places taken')).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Download as a spreadsheet' }),
    ).toHaveAttribute(
      'href',
      '/api/proxy/v1/admin/events/e1/registrations/export',
    );
  });
});
