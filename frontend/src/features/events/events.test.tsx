import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactElement } from 'react';
import { ApiError } from '@/lib/api/api-error';
import { browserApi } from '@/lib/api/browser-client';
import { eventWhen, fromChapterInput, toChapterInput } from '@/lib/dates';
import { EventDetailView } from './components/admin/event-detail-view';
import { NewEventView } from './components/admin/new-event-view';
import { EventDetail } from './components/public/event-detail';
import { eventsHref, readEventQuery } from './public-events';
import { eventSchema, toEventInput, toEventValues } from './schemas';
import type { AdminEvent, EventRights, PublicEvent } from './types';

jest.mock('@/lib/api/browser-client', () => ({ browserApi: jest.fn() }));
jest.mock('@/lib/api/server-client', () => ({ apiRequest: jest.fn() }));
jest.mock('@/features/settings/actions/refresh-public-site', () => ({
  refreshPublicSite: jest.fn().mockResolvedValue(undefined),
}));
const push = jest.fn();
jest.mock('next/navigation', () => ({ useRouter: () => ({ push }) }));
const api = jest.mocked(browserApi);
jest.setTimeout(30_000);
// jsdom has no PointerEvent, which Base UI's switch creates on a click.
window.PointerEvent ??= MouseEvent as typeof PointerEvent;

const show = (ui: ReactElement) =>
  render(
    <QueryClientProvider client={new QueryClient()}>{ui}</QueryClientProvider>,
  );

const RIGHTS: EventRights = {
  canCreate: true,
  canUpdate: true,
  canPublish: true,
  canArchive: true,
  canManageCategories: true,
  canReadRegistrations: true,
  canManageParticipants: true,
};
const PUBLIC: PublicEvent = {
  slug: 'rust-2026',
  title: 'Rust night',
  summary: null,
  category: { slug: 'workshop', name: 'Workshop' },
  bannerUrl: null,
  startAt: '2026-03-01T04:00:00.000Z',
  endAt: '2026-03-01T06:00:00.000Z',
  venue: 'Room 1',
  isOnline: false,
  status: 'UPCOMING',
  description: null,
  onlineUrl: null,
  speakers: [],
  partners: [],
  reportContent: null,
  reportFileUrl: null,
  albumSlug: null,
  registration: null,
  participantCount: 0,
  participants: null,
};
const EVENT: AdminEvent = {
  ...PUBLIC,
  id: 'e1',
  categoryId: 'c1',
  publishedAt: null,
  deletedAt: null,
  partnerIds: [],
  speakers: [],
  registration: {
    isEnabled: false,
    openAt: null,
    closeAt: null,
    capacity: null,
    fields: [],
    status: null,
    registeredCount: 0,
  },
  showParticipants: false,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};
const CATEGORY = {
  id: 'c1',
  slug: 'workshop',
  name: 'Workshop',
  description: null,
  isActive: true,
  eventCount: 0,
};
const MEMBER = {
  id: 'm1',
  fullName: 'Ayesha Rahman',
  department: 'CSE',
  batch: '54',
  photoUrl: null,
};

/** Answers reads; `write` handles everything else. */
function serve(
  event: AdminEvent,
  write: (path: string) => unknown = () => event,
) {
  api.mockImplementation((path, options) => {
    if (options?.method) return Promise.resolve(write(path)) as never;
    const body = path.startsWith('/admin/event-categories')
      ? [CATEGORY]
      : path.endsWith('/options')
        ? { partners: [{ id: 'p1', name: 'Acme' }] }
        : path.includes('member-options')
          ? [MEMBER]
          : event;
    return Promise.resolve(body) as never;
  });
}
const writes = () =>
  api.mock.calls.filter(([, options]) => options?.method !== undefined);
beforeEach(() => jest.clearAllMocks());

describe('dates', () => {
  it('are shown in Bangladesh time wherever the reader is', () => {
    expect(eventWhen('2026-02-28T19:00:00Z', '2026-02-28T21:30:00Z')).toEqual({
      date: '1 March 2026',
      weekday: 'Sunday',
      time: expect.stringMatching(/^1:00\sAM to 3:30\sAM$/),
      day: '1',
      month: 'Mar',
    });
    expect(
      eventWhen('2026-03-01T04:00:00Z', '2026-03-02T04:00:00Z'),
    ).toMatchObject({ date: '1 March 2026 to 2 March 2026', weekday: null });
  });

  it('survive the way through the form field', () => {
    expect(toChapterInput('2026-02-28T19:00:00.000Z')).toBe('2026-03-01T01:00');
    expect(fromChapterInput('2026-03-01T01:00')).toBe(
      '2026-03-01T01:00:00+06:00',
    );
  });
});

describe('filters in the address (EVT-06)', () => {
  it('are read and written', () => {
    const query = readEventQuery({
      status: 'upcoming',
      year: '2026',
      category: 'workshop',
    });
    expect(query).toEqual({
      status: 'UPCOMING',
      year: '2026',
      category: 'workshop',
      cursor: '',
    });
    expect(eventsHref(query)).toBe(
      '/events?status=upcoming&year=2026&category=workshop',
    );
    expect(eventsHref({})).toBe('/events');
  });

  it('ignore nonsense instead of failing', () => {
    expect(
      readEventQuery({ status: 'soon', year: '12', category: ['a', 'b'] }),
    ).toEqual({ status: '', year: '', category: '', cursor: '' });
  });
});

describe('event values', () => {
  it('refuse an end before the start', () => {
    const values = { ...toEventValues(EVENT), endAt: '2026-03-01T09:59' };
    expect(eventSchema.safeParse(values).error?.issues).toEqual([
      expect.objectContaining({ path: ['endAt'] }),
    ]);
  });

  it('drop the link of an event that is not online', () => {
    const values = { ...toEventValues(EVENT), onlineUrl: 'https://a.example' };
    expect(toEventInput(values)).toMatchObject({
      onlineUrl: null,
      startAt: '2026-03-01T10:00:00+06:00',
    });
    expect(toEventInput({ ...values, isOnline: true })).toMatchObject({
      onlineUrl: 'https://a.example',
    });
  });
});

describe('EventDetail', () => {
  it('leaves out every part without data', () => {
    render(<EventDetail event={PUBLIC} />);
    expect(screen.queryAllByRole('heading', { level: 2 })).toEqual([]);
    expect(screen.getByText('Room 1')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Join online/ })).toBeNull();
  });

  it('links members to their profile and guests to their own page', () => {
    render(
      <EventDetail
        event={{
          ...PUBLIC,
          isOnline: true,
          onlineUrl: 'https://meet.example',
          speakers: [
            {
              name: 'Ayesha',
              designation: null,
              photoUrl: null,
              profileUrl: 'https://ignored.example',
              memberSlug: 'ayesha',
            },
            {
              name: 'Guest',
              designation: 'Engineer',
              photoUrl: null,
              profileUrl: 'https://guest.example',
              memberSlug: null,
            },
          ],
        }}
      />,
    );
    expect(screen.getByRole('link', { name: 'Ayesha' })).toHaveAttribute(
      'href',
      '/members/ayesha',
    );
    expect(screen.getByRole('link', { name: /^Guest/ })).toHaveAttribute(
      'href',
      'https://guest.example',
    );
    expect(screen.getByRole('link', { name: /Join online/ })).toHaveAttribute(
      'href',
      'https://meet.example',
    );
  });
});

describe('dashboard', () => {
  it('adds an event as a draft and opens it', async () => {
    serve(EVENT);
    show(<NewEventView />);
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'Add as draft' }));
    expect(await screen.findByText('Enter the title.')).toBeInTheDocument();
    expect(screen.getByLabelText('Title')).toHaveAttribute(
      'aria-invalid',
      'true',
    );
    expect(writes()).toEqual([]);

    await user.type(screen.getByLabelText('Title'), 'Rust night');
    await screen.findByRole('option', { name: 'Workshop' });
    await user.selectOptions(screen.getByLabelText('Category'), 'c1');
    await user.type(screen.getByLabelText('Starts'), '2026-03-01T10:00');
    await user.type(screen.getByLabelText('Ends'), '2026-03-01T12:00');
    await user.click(screen.getByLabelText('Acme'));
    await user.click(screen.getByRole('button', { name: 'Add as draft' }));
    await waitFor(() =>
      expect(push).toHaveBeenCalledWith('/dashboard/events/e1'),
    );
    expect(writes()).toEqual([
      [
        '/admin/events',
        {
          method: 'POST',
          body: expect.objectContaining({
            title: 'Rust night',
            categoryId: 'c1',
            startAt: '2026-03-01T10:00:00+06:00',
            partnerIds: ['p1'],
          }),
        },
      ],
    ]);
  });

  it('explains why an event cannot be published yet', async () => {
    serve({ ...EVENT, venue: null }, () =>
      Promise.reject(
        new ApiError(422, {
          statusCode: 422,
          code: 'EVENT_VENUE_REQUIRED',
          message: 'x',
        }),
      ),
    );
    show(<EventDetailView id="e1" rights={RIGHTS} />);
    await userEvent.click(
      await screen.findByRole('button', { name: 'Publish' }),
    );
    expect(await screen.findByText(/Enter a venue/)).toBeInTheDocument();
  });

  it('asks before archiving', async () => {
    serve({ ...EVENT, publishedAt: EVENT.createdAt });
    show(<EventDetailView id="e1" rights={RIGHTS} />);
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: 'Archive' }));
    expect(writes()).toEqual([]);
    await user.click(screen.getByRole('button', { name: 'Archive event' }));
    await waitFor(() =>
      expect(writes()).toEqual([['/admin/events/e1', { method: 'DELETE' }]]),
    );
  });

  it('shows only what the admin may do', async () => {
    serve(EVENT);
    show(
      <EventDetailView
        id="e1"
        rights={{ ...RIGHTS, canPublish: false, canArchive: false }}
      />,
    );
    await screen.findByRole('heading', { level: 1, name: 'Rust night' });
    expect(screen.queryByRole('button', { name: 'Publish' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Archive' })).toBeNull();
  });

  it('picks a member as speaker with the keyboard', async () => {
    serve(EVENT);
    show(<EventDetailView id="e1" rights={RIGHTS} />);
    const user = userEvent.setup();
    await user.click(await screen.findByRole('tab', { name: 'Speakers' }));
    await user.click(screen.getByRole('button', { name: 'Add a speaker' }));
    const dialog = within(await screen.findByRole('dialog'));
    const field = dialog.getByRole('combobox', { name: 'Find a member' });
    await user.type(field, 'aye');
    await dialog.findByRole('option', { name: /Ayesha Rahman/ });
    await user.keyboard('{Enter}');
    expect(dialog.getByLabelText('Name')).toHaveValue('Ayesha Rahman');
    await user.click(dialog.getByRole('button', { name: 'Add speaker' }));
    await waitFor(() => expect(writes()).toHaveLength(1));
    expect(writes()[0]).toEqual([
      '/admin/events/e1/speakers',
      {
        method: 'POST',
        body: {
          memberId: 'm1',
          name: 'Ayesha Rahman',
          designation: null,
          profileUrl: null,
        },
      },
    ]);
  });
});
