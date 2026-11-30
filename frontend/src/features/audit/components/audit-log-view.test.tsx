import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ApiError } from '@/lib/api/api-error';
import { browserApi } from '@/lib/api/browser-client';
import type { AuditEntry, AuditEntryList } from '../types';
import { AuditLogView } from './audit-log-view';
import { RecentActivity } from './recent-activity';

jest.mock('@/lib/api/browser-client', () => ({ browserApi: jest.fn() }));
const api = jest.mocked(browserApi);

const ASSIGN: AuditEntry = {
  id: 'e1',
  createdAt: '2026-11-30T10:00:00.000Z',
  action: 'ROLE_ASSIGN',
  entityType: 'user_role',
  actor: { kind: 'MEMBER', name: 'Sam Super' },
  subject: { name: 'Tara Target' },
  via: null,
  changes: [
    { field: 'role', before: null, after: 'EXECUTIVE_ADMIN', redacted: false },
  ],
};

const PROFILE: AuditEntry = {
  id: 'e2',
  createdAt: '2026-11-29T10:00:00.000Z',
  action: 'UPDATE',
  entityType: 'member',
  actor: { kind: 'SYSTEM', name: 'System: roster import' },
  subject: { name: 'Eve Exec' },
  via: 'admin-invite',
  changes: [
    { field: 'email', before: null, after: null, redacted: true },
    { field: 'bio', before: null, after: 'Hello', redacted: false },
  ],
};

const list = (items: AuditEntry[], total = items.length): AuditEntryList => ({
  items,
  total,
  page: 1,
  pageSize: 20,
});

function renderWith(node: React.ReactNode) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>{node}</QueryClientProvider>,
  );
}

const lastPath = () => api.mock.calls.at(-1)?.[0] as string;

beforeEach(() => {
  api.mockReset();
});

describe('AuditLogView (ADM-06, ADM-01)', () => {
  it('lists changes as sentences with who and when', async () => {
    api.mockResolvedValue(list([ASSIGN, PROFILE]));
    renderWith(<AuditLogView />);

    const table = await screen.findByRole('table');
    const rows = within(table).getAllByRole('row');
    expect(rows).toHaveLength(3);
    expect(rows[1]).toHaveTextContent('Sam Super');
    expect(rows[1]).toHaveTextContent(
      'Gave Tara Target the Executive Admin role',
    );
    expect(rows[2]).toHaveTextContent('System: roster import');
    expect(table).not.toHaveTextContent('EXECUTIVE_ADMIN');
    expect(lastPath()).toBe('/admin/audit-logs?page=1&pageSize=20');
  });

  it('opens a details panel that explains the change in words, keyboard first', async () => {
    api.mockResolvedValue(list([PROFILE]));
    const user = userEvent.setup();
    renderWith(<AuditLogView />);

    const open = await screen.findByRole('button', {
      name: 'Changed the member record of Eve Exec',
    });
    open.focus();
    await user.keyboard('{Enter}');

    const panel = await screen.findByRole('dialog');
    expect(panel).toHaveTextContent('Admin invitation');
    expect(panel).toHaveTextContent('Email: changed (hidden for privacy)');
    expect(panel).toHaveTextContent('Bio: not set → Hello');
    expect(panel).not.toHaveTextContent('{');

    await user.keyboard('{Escape}');
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    );
  });

  it('sends the chosen filters, with an inclusive end date', async () => {
    api.mockResolvedValue(list([ASSIGN]));
    const user = userEvent.setup();
    renderWith(<AuditLogView />);
    await screen.findByRole('table');

    await user.selectOptions(
      screen.getByLabelText('What happened'),
      'ROLE_ASSIGN',
    );
    await user.selectOptions(screen.getByLabelText('Records'), 'user_role');
    await user.type(screen.getByLabelText('From'), '2026-11-01');
    await user.type(screen.getByLabelText('To'), '2026-11-30');
    await user.type(screen.getByLabelText('Who'), 'sam');

    await waitFor(() => expect(lastPath()).toContain('actor=sam'));
    const query = new URLSearchParams(lastPath().split('?')[1]);
    expect(query.get('action')).toBe('ROLE_ASSIGN');
    expect(query.get('entityType')).toBe('user_role');
    expect(query.get('from')).toBe(new Date(2026, 10, 1).toISOString());
    expect(query.get('to')).toBe(new Date(2026, 11, 1).toISOString());
    expect(query.get('page')).toBe('1');
  });

  it('explains a reversed date range instead of asking the API', async () => {
    api.mockResolvedValue(list([ASSIGN]));
    const user = userEvent.setup();
    renderWith(<AuditLogView />);
    await screen.findByRole('table');
    const calls = api.mock.calls.length;

    // Typed as raw values: the inputs' min/max only guide the date picker.
    await user.type(screen.getByLabelText('To'), '2026-11-01');
    await user.type(screen.getByLabelText('From'), '2026-11-30');

    expect(
      await screen.findByText(
        'The “From” date must be on or before the “To” date.',
      ),
    ).toBeInTheDocument();
    expect(
      api.mock.calls.slice(calls).map(([path]) => path),
    ).not.toContainEqual(expect.stringContaining('from=2026-11-29'));
  });

  it('shows the empty state, and a filtered empty state', async () => {
    api.mockResolvedValue(list([]));
    const user = userEvent.setup();
    renderWith(<AuditLogView />);

    expect(
      await screen.findByText('No activity has been recorded yet.'),
    ).toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText('What happened'), 'DELETE');
    expect(
      await screen.findByText('No activity matches these filters.'),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Clear filters' }));
    expect(screen.getByLabelText('What happened')).toHaveValue('');
  });

  it('says so in plain words when loading fails', async () => {
    api.mockRejectedValue(
      new ApiError(500, {
        statusCode: 500,
        code: 'INTERNAL_ERROR',
        message: 'boom',
        requestId: null,
      }),
    );
    renderWith(<AuditLogView />);
    expect(
      await screen.findByText(
        'We could not load the activity log. Try again in a moment.',
      ),
    ).toBeInTheDocument();
  });
});

describe('RecentActivity (ADM-02)', () => {
  it('shows the latest five changes and links to the full log', async () => {
    api.mockResolvedValue(list([ASSIGN]));
    renderWith(<RecentActivity />);

    const widget = screen.getByRole('region', { name: 'Recent activity' });
    expect(
      await within(widget).findByText(
        /Gave Tara Target the Executive Admin role/,
      ),
    ).toBeInTheDocument();
    expect(
      within(widget).getByRole('link', { name: 'View all activity' }),
    ).toHaveAttribute('href', '/dashboard/audit');
    expect(lastPath()).toBe('/admin/audit-logs?page=1&pageSize=5');
  });

  it('has an empty state', async () => {
    api.mockResolvedValue(list([]));
    renderWith(<RecentActivity />);
    expect(
      await screen.findByText('No activity recorded yet.'),
    ).toBeInTheDocument();
  });
});
