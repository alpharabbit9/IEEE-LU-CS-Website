import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactElement } from 'react';
import { ApiError } from '@/lib/api/api-error';
import { browserApi } from '@/lib/api/browser-client';
import { ApplicationsView } from './components/applications-view';
import { JoinForm } from './components/join-form';
import { PendingApplications } from './components/pending-applications';
import type { ApplicationDetail } from './types';

jest.mock('@/lib/api/browser-client', () => ({ browserApi: jest.fn() }));
const api = jest.mocked(browserApi);
jest.setTimeout(30_000);
beforeEach(() => jest.resetAllMocks());

const show = (ui: ReactElement) =>
  render(
    <QueryClientProvider client={new QueryClient()}>{ui}</QueryClientProvider>,
  );

describe('JoinForm', () => {
  const ANSWERS = {
    'Full name': 'Ayesha Rahman',
    Email: 'ayesha@example.org',
    Phone: '+880 1700-000000',
    'Student ID': '0182220012001',
    Department: 'CSE',
    Batch: '62',
    'Your interests': 'Machine learning',
    'Why do you want to join?': 'I want to learn with others.',
  };
  const send = async (user: ReturnType<typeof userEvent.setup>) => {
    for (const [label, answer] of Object.entries(ANSWERS)) {
      await user.click(screen.getByLabelText(label));
      await user.paste(answer);
    }
    await user.click(screen.getByRole('button', { name: 'Send application' }));
  };

  it('sends the application and says where the answer will go', async () => {
    api.mockResolvedValue(null);
    const user = userEvent.setup();
    show(<JoinForm />);
    await send(user);
    expect(
      await screen.findByRole('heading', {
        name: 'We received your application',
      }),
    ).toHaveFocus();
    expect(screen.getByText('ayesha@example.org')).toBeInTheDocument();
    expect(api).toHaveBeenCalledWith('/applications', {
      method: 'POST',
      body: expect.objectContaining({
        name: 'Ayesha Rahman',
        studentId: '0182220012001',
        ieeeMembershipNumber: '',
        elapsedMs: expect.any(Number),
      }),
    });
  });

  it('explains each missing answer beside its field and sends nothing', async () => {
    const user = userEvent.setup();
    show(<JoinForm />);
    await user.click(screen.getByRole('button', { name: 'Send application' }));
    expect(await screen.findByText('Enter your full name.')).toBeVisible();
    expect(screen.getByLabelText('Full name')).toHaveFocus();
    expect(screen.getByLabelText('Phone')).toHaveAccessibleDescription(
      'Enter a phone number of 7 to 15 digits.',
    );
    expect(
      screen.getByLabelText('IEEE membership number (optional)'),
    ).toBeValid();
    expect(api).not.toHaveBeenCalled();
  });

  it.each([
    [409, 'APPLICATION_ALREADY_OPEN', /already have an application/],
    [429, 'RATE_LIMITED', /ten minutes/],
    [502, 'API_UNREACHABLE', /answers are still here/],
  ])('explains a %s and keeps the answers', async (status, code, text) => {
    api.mockRejectedValue(new ApiError(status, { code }));
    const user = userEvent.setup();
    show(<JoinForm />);
    await send(user);
    expect(await screen.findByRole('alert')).toHaveTextContent(text);
    expect(screen.getByLabelText('Full name')).toHaveValue('Ayesha Rahman');
  });
});

describe('dashboard', () => {
  const APPLICATION: ApplicationDetail = {
    id: 'a1',
    name: 'Ayesha Rahman',
    email: 'ayesha@example.org',
    department: 'CSE',
    batch: '62',
    status: 'SUBMITTED',
    createdAt: '2026-12-01T10:00:00Z',
    phone: '+880 1700-000000',
    studentId: '0182220012001',
    ieeeMembershipNumber: null,
    interests: 'Machine learning',
    motivation: 'I want to learn with others.',
    reviewedBy: null,
    reviewedAt: null,
    reviewNotes: null,
  };
  /** A small stand-in for the API that remembers one application. */
  const serve = (
    initial: Partial<ApplicationDetail> | null,
    refuse?: ApiError,
  ) => {
    let current = initial && { ...APPLICATION, ...initial };
    api.mockImplementation((path, options) => {
      if (options?.method === 'POST') {
        if (refuse) return Promise.reject(refuse);
        const status = path.endsWith('start-review')
          ? 'UNDER_REVIEW'
          : path.endsWith('approve')
            ? 'APPROVED'
            : 'REJECTED';
        current = {
          ...current!,
          status,
          reviewedBy: 'Erin',
          reviewedAt: '2026-12-02T10:00:00Z',
        };
        return Promise.resolve(current);
      }
      if (path.includes('?')) {
        const items = current ? [current] : [];
        return Promise.resolve({
          items,
          total: items.length,
          page: 1,
          pageSize: 20,
        });
      }
      return Promise.resolve(current);
    });
  };
  const openPanel = async (user: ReturnType<typeof userEvent.setup>) => {
    await user.click(
      await screen.findByRole('button', { name: 'Ayesha Rahman' }),
    );
    return within(await screen.findByRole('dialog', { name: 'Ayesha Rahman' }));
  };

  it('leads from submitted through review to approved, asking before the last step', async () => {
    serve({});
    const user = userEvent.setup();
    show(<ApplicationsView canReview />);
    const panel = await openPanel(user);
    expect(await panel.findByText('+880 1700-000000')).toBeVisible();
    expect(panel.queryByRole('button', { name: 'Approve' })).toBeNull();
    await user.click(panel.getByRole('button', { name: 'Start review' }));
    await user.click(await panel.findByRole('button', { name: 'Approve' }));

    const confirm = within(await screen.findByRole('alertdialog'));
    expect(api).not.toHaveBeenCalledWith(
      '/admin/applications/a1/approve',
      expect.anything(),
    );
    await user.click(
      confirm.getByRole('button', { name: 'Approve and invite' }),
    );
    await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());
    expect(panel.getByText('Approved')).toBeVisible();
    expect(panel.queryByRole('button', { name: 'Reject' })).toBeNull();
  });

  it('needs a note to reject', async () => {
    serve({ status: 'UNDER_REVIEW' });
    const user = userEvent.setup();
    show(<ApplicationsView canReview />);
    const panel = await openPanel(user);
    await user.click(await panel.findByRole('button', { name: 'Reject' }));
    const dialog = within(await screen.findByRole('alertdialog'));
    const confirm = dialog.getByRole('button', { name: 'Reject application' });
    await user.click(confirm);
    expect(await dialog.findByText('Say briefly why.')).toBeVisible();
    await user.type(
      dialog.getByLabelText('Note for the chapter'),
      'Not a student here.',
    );
    await user.click(confirm);
    await waitFor(() =>
      expect(api).toHaveBeenCalledWith('/admin/applications/a1/reject', {
        method: 'POST',
        body: { note: 'Not a student here.' },
      }),
    );
  });

  it('keeps the dialog open and explains why an approval was refused', async () => {
    serve(
      { status: 'UNDER_REVIEW' },
      new ApiError(409, { code: 'APPLICANT_MATCH_CONFLICT' }),
    );
    const user = userEvent.setup();
    show(<ApplicationsView canReview />);
    const panel = await openPanel(user);
    await user.click(await panel.findByRole('button', { name: 'Approve' }));
    const dialog = within(await screen.findByRole('alertdialog'));
    await user.click(
      dialog.getByRole('button', { name: 'Approve and invite' }),
    );
    expect(await dialog.findByRole('alert')).toHaveTextContent(
      /different name/,
    );
  });

  it('shows no decisions to someone who may only read', async () => {
    serve({});
    const user = userEvent.setup();
    show(<ApplicationsView canReview={false} />);
    const panel = await openPanel(user);
    await panel.findByText('+880 1700-000000');
    expect(panel.queryByRole('button', { name: 'Start review' })).toBeNull();
  });

  it('counts what waits on the Overview, and says when nothing does', async () => {
    serve({});
    const { unmount } = show(<PendingApplications />);
    expect(await screen.findByText('waiting for a decision')).toBeVisible();
    expect(screen.getByText('Ayesha Rahman')).toBeVisible();
    unmount();
    serve(null);
    show(<PendingApplications />);
    expect(
      await screen.findByText('No applications are waiting for a decision.'),
    ).toBeVisible();
  });
});
