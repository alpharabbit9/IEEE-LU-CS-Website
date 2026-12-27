import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactElement } from 'react';
import type { MyAchievement } from '@/features/achievements/types';
import { NotificationBell } from '@/features/notifications/components/notification-bell';
import { ApiError } from '@/lib/api/api-error';
import { browserApi } from '@/lib/api/browser-client';
import { MySubmissionsView } from './components/my-submissions-view';
import { ReviewQueueView } from './components/review-queue-view';
import type { MySubmission, SubmissionDetail } from './types';

jest.mock('@/lib/api/browser-client', () => ({ browserApi: jest.fn() }));
const api = jest.mocked(browserApi);
jest.setTimeout(30_000);
window.PointerEvent ??= MouseEvent as typeof PointerEvent;
beforeEach(() => api.mockReset());

const show = (ui: ReactElement) =>
  render(
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { queries: { retry: false } } })
      }
    >
      {ui}
    </QueryClientProvider>,
  );

const MINE: MyAchievement = {
  id: 'a1',
  submissionId: 's1',
  title: 'First place',
  category: { id: 'c1', slug: 'hackathon', name: 'Hackathon' },
  rank: '1st',
  issuer: null,
  eventName: null,
  achievementDate: '2026-03-01',
  description: null,
  proofUrl: null,
  hasProofFile: false,
  project: null,
  memberId: 'm1',
  status: 'RETURNED',
  feedback: 'Add a photo.',
  isPublic: true,
};
const submission = (over: Partial<MySubmission> = {}): MySubmission => ({
  id: 's1',
  contentType: 'ACHIEVEMENT',
  contentId: 'a1',
  title: 'First place',
  status: 'RETURNED',
  feedback: 'Add a photo.',
  submittedAt: '2026-03-02T10:00:00.000Z',
  updatedAt: '2026-03-02T10:00:00.000Z',
  ...over,
});
const DETAIL: SubmissionDetail = {
  id: 's1',
  contentType: 'ACHIEVEMENT',
  contentId: 'a1',
  title: 'First place',
  status: 'UNDER_REVIEW',
  author: { memberId: 'm1', name: 'Ada Author' },
  submittedAt: '2026-03-02T10:00:00.000Z',
  feedback: null,
  canPublish: true,
  history: [],
};

type Handler = (path: string, options?: { body?: unknown }) => unknown;
/** Routes like "GET /path", matched by their beginning, longest first. */
function serve(routes: Record<string, Handler | object>) {
  const keys = Object.keys(routes).sort((a, b) => b.length - a.length);
  api.mockImplementation((path, options) => {
    const call = `${options?.method ?? 'GET'} ${path}`;
    const key = keys.find((one) => call.startsWith(one));
    if (!key) throw new Error(`Unexpected call ${call}`);
    const answer = routes[key];
    try {
      return Promise.resolve(
        typeof answer === 'function'
          ? (answer as Handler)(path, options)
          : answer,
      ) as never;
    } catch (error) {
      return Promise.reject(error as Error);
    }
  });
}
const calls = (method: string) =>
  api.mock.calls.filter(([, options]) => options?.method === method);
const CATEGORIES = { 'GET /achievements/categories': [MINE.category] };

describe('my submissions', () => {
  it('shows the state in words and the note of the reviewer', async () => {
    serve({ 'GET /me/submissions': [submission()] });
    show(<MySubmissionsView />);
    expect(await screen.findByText('Needs changes')).toBeInTheDocument();
    expect(screen.getByText('Add a photo.')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Edit and resubmit' }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Discard' }),
    ).not.toBeInTheDocument();
  });

  it('checks the form before anything is sent', async () => {
    const user = userEvent.setup();
    serve({ ...CATEGORIES, 'GET /me/submissions': [] });
    show(<MySubmissionsView />);
    await user.click(
      screen.getByRole('button', { name: /^Add an achievement/ }),
    );
    await user.click(screen.getByRole('button', { name: 'Submit for review' }));
    expect(
      await screen.findByText('Write a title of at least 3 letters.'),
    ).toBeInTheDocument();
    expect(screen.getByText('Choose a category.')).toBeInTheDocument();
    expect(calls('POST')).toHaveLength(0);
  });

  it('does not create a second one when only the file failed', async () => {
    const user = userEvent.setup();
    let uploads = 0;
    serve({
      ...CATEGORIES,
      'GET /me/submissions': [],
      'POST /me/achievements/a1/proof': () => {
        uploads += 1;
        if (uploads === 1) throw new ApiError(500, null);
        return MINE;
      },
      'POST /me/achievements': MINE,
      'PUT /me/achievements/a1': MINE,
      'POST /me/submissions/s1/submit': {},
    });
    show(<MySubmissionsView />);
    await user.click(
      screen.getByRole('button', { name: /^Add an achievement/ }),
    );
    await user.type(screen.getByLabelText('Title'), 'First place');
    await screen.findByRole('option', { name: 'Hackathon' });
    await user.selectOptions(screen.getByLabelText('Category'), 'c1');
    await user.type(screen.getByLabelText('Date'), '2026-03-01');
    await user.upload(
      screen.getByLabelText('Proof file (optional)'),
      new File(['x'], 'proof.pdf', { type: 'application/pdf' }),
    );
    const submit = screen.getByRole('button', { name: 'Submit for review' });
    await user.click(submit);
    expect(
      await screen.findByText(/Your text is saved, but not the file/),
    ).toBeInTheDocument();
    await user.click(submit);
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: /^Add an achievement/ }),
      ).toBeNull(),
    );
    expect(calls('POST').map(([path]) => path)).toEqual([
      '/me/achievements',
      '/me/achievements/a1/proof',
      '/me/achievements/a1/proof',
      '/me/submissions/s1/submit',
    ]);
    expect(calls('PUT')).toHaveLength(1);
  });

  it('lets the member hide a published one', async () => {
    const user = userEvent.setup();
    serve({
      'GET /me/submissions': [
        submission({ status: 'APPROVED', feedback: null }),
      ],
      'GET /me/achievements/a1': { ...MINE, status: 'APPROVED' },
      'PATCH /me/achievements/a1/visibility': MINE,
    });
    show(<MySubmissionsView />);
    const toggle = await screen.findByRole('switch', {
      name: /Show on the website/,
    });
    expect(toggle).toBeChecked();
    await user.click(toggle);
    expect(api).toHaveBeenCalledWith('/me/achievements/a1/visibility', {
      method: 'PATCH',
      body: { isPublic: false },
    });
  });
});

describe('review queue', () => {
  const routes = (detail: SubmissionDetail) => ({
    ...CATEGORIES,
    'GET /admin/submissions?': {
      items: [detail],
      total: 1,
      page: 1,
      pageSize: 20,
    },
    'GET /admin/submissions/s1': detail,
    'GET /admin/achievements/a1/proof': {
      url: 'https://storage.example/signed',
    },
    'GET /admin/achievements/a1': { ...MINE, hasProofFile: true },
  });
  const open = async (detail = DETAIL, more = {}) => {
    const user = userEvent.setup();
    serve({ ...routes(detail), ...more });
    show(<ReviewQueueView canRecord />);
    await user.click(
      await screen.findByRole('button', { name: 'First place' }),
    );
    await screen.findByRole('heading', { name: 'History' });
    return user;
  };

  it('opens the proof through its short-lived link', async () => {
    await open();
    expect(
      await screen.findByRole('link', { name: /Open the proof/ }),
    ).toHaveAttribute('href', 'https://storage.example/signed');
  });

  it('keeps the proof locked after the review', async () => {
    await open({ ...DETAIL, status: 'APPROVED' });
    expect(await screen.findByText(/locked/)).toBeInTheDocument();
    expect(api).not.toHaveBeenCalledWith('/admin/achievements/a1/proof');
  });

  it('asks for a note before sending something back', async () => {
    const user = await open(DETAIL, {
      'POST /admin/submissions/s1/return': { ...DETAIL, status: 'RETURNED' },
    });
    await user.click(screen.getByRole('button', { name: 'Ask for changes' }));
    const dialog = await screen.findByRole('dialog', {
      name: 'Ask for changes?',
    });
    await user.click(within(dialog).getByRole('button', { name: 'Send back' }));
    expect(
      within(dialog).getByText('Write a short note for the author.'),
    ).toBeInTheDocument();
    expect(calls('POST')).toHaveLength(0);
    await user.type(
      within(dialog).getByLabelText('What should change?'),
      'Add the date.',
    );
    await user.click(within(dialog).getByRole('button', { name: 'Send back' }));
    await waitFor(() =>
      expect(api).toHaveBeenCalledWith('/admin/submissions/s1/return', {
        method: 'POST',
        body: { feedback: 'Add the date.' },
      }),
    );
  });

  it('offers no approval to someone who may only review', async () => {
    await open({ ...DETAIL, canPublish: false });
    expect(
      screen.queryByRole('button', { name: 'Approve' }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Reject' })).toBeInTheDocument();
  });
});

describe('notification bell', () => {
  it('says how many are unread and marks them read', async () => {
    const user = userEvent.setup();
    serve({
      'GET /me/notifications': {
        unreadCount: 1,
        items: [
          {
            id: 'n1',
            type: 'SUBMISSION_APPROVED',
            title: 'Your submission is published',
            message: '“First place” was approved.',
            isRead: false,
            createdAt: '2026-03-02T10:00:00.000Z',
          },
        ],
      },
      'POST /me/notifications/read': {},
    });
    show(<NotificationBell />);
    await user.click(
      await screen.findByRole('button', { name: 'Notifications, 1 unread' }),
    );
    expect(
      await screen.findByText('Your submission is published'),
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Mark all as read' }));
    expect(api).toHaveBeenCalledWith('/me/notifications/read', {
      method: 'POST',
    });
  });
});
