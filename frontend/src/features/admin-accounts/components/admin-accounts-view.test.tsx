import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ApiError } from '@/lib/api/api-error';
import { browserApi } from '@/lib/api/browser-client';
import type { AdminAccount, AdminAccountList } from '../types';
import { AdminAccountsView } from './admin-accounts-view';

jest.mock('@/lib/api/browser-client', () => ({ browserApi: jest.fn() }));
const api = jest.mocked(browserApi);

const DOMAINS = [
  { code: 'EVENTS', name: 'Events', description: null },
  { code: 'GALLERY', name: 'Gallery', description: null },
];

const account = (overrides: Partial<AdminAccount>): AdminAccount => ({
  id: 'member-x',
  slug: 'x',
  fullName: 'X',
  email: 'x@example.org',
  membershipStatus: 'ACTIVE',
  roles: ['MEMBER'],
  scopes: [],
  createdAt: '2026-11-27T00:00:00.000Z',
  ...overrides,
});

const SELF = account({
  id: 'self',
  fullName: 'Sam Super',
  email: 'sam@example.org',
  roles: ['MEMBER', 'SUPER_ADMIN'],
});
const MIA = account({
  id: 'mia',
  fullName: 'Mia Member',
  email: 'mia@example.org',
});
const DAN = account({
  id: 'dan',
  fullName: 'Dan Department',
  roles: ['DEPARTMENT_ADMIN', 'MEMBER'],
  scopes: ['GALLERY'],
});

const list = (items: AdminAccount[]): AdminAccountList => ({
  items,
  total: items.length,
  page: 1,
  pageSize: 20,
});

const conflict = (code: string, message: string) =>
  new ApiError(422, { statusCode: 422, code, message, requestId: null });

/** Answers the API like the backend would, from a list the test controls. */
function serve(accounts: AdminAccount[]) {
  api.mockImplementation(async (path: string, options = {}) => {
    if (path === '/admin/content-domains') return DOMAINS;
    if (path.startsWith('/admin/accounts?')) return list(accounts);
    if (options.method === 'POST' && path === '/admin/accounts') {
      return account({ id: 'new', fullName: 'Nora New' });
    }
    return accounts[0];
  });
}

function renderView() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  render(
    <QueryClientProvider client={client}>
      <AdminAccountsView selfId="self" />
    </QueryClientProvider>,
  );
}

const listCalls = () =>
  api.mock.calls
    .map(([path]) => path)
    .filter((path) => path.startsWith('/admin/accounts?'));

beforeEach(() => {
  api.mockReset();
});

describe('AdminAccountsView', () => {
  it('lists every account: admins with their roles, everyone else as Member', async () => {
    serve([SELF, MIA, DAN]);
    renderView();

    const table = await screen.findByRole('table');
    const rows = within(table).getAllByRole('row').slice(1);
    expect(rows).toHaveLength(3);
    expect(rows[0]).toHaveTextContent('Sam Super (you)');
    expect(rows[0]).toHaveTextContent('Super Admin');
    expect(rows[1]).toHaveTextContent('Mia Member');
    expect(rows[1]).toHaveTextContent('Member');
    expect(await within(rows[2]).findByText('Gallery')).toBeInTheDocument();
    expect(rows[2]).toHaveTextContent('Department Admin');
    expect(screen.getByText('Showing 1–3 of 3 accounts')).toBeInTheDocument();
  });

  it('shows the empty state when nothing matches', async () => {
    serve([]);
    renderView();
    expect(
      await screen.findByText('No accounts match these filters.'),
    ).toBeInTheDocument();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
  });

  it('explains a failed load in plain words', async () => {
    api.mockRejectedValue(new ApiError(500, null));
    renderView();
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'We could not load the accounts. Try again in a moment.',
    );
  });

  it('searches once typing pauses and filters by role from the first page', async () => {
    serve([SELF]);
    const user = userEvent.setup();
    renderView();
    await screen.findByRole('table');

    await user.type(screen.getByLabelText('Search'), 'mia');
    await waitFor(() => expect(listCalls().at(-1)).toContain('search=mia'));
    expect(listCalls().some((path) => path.includes('search=m&'))).toBe(false);

    await user.selectOptions(screen.getByLabelText('Show'), 'ADMINS');
    await waitFor(() => expect(listCalls().at(-1)).toContain('role=ADMINS'));
    expect(listCalls().at(-1)).toContain('page=1');

    await user.selectOptions(screen.getByLabelText('Sort by'), 'name_asc');
    await waitFor(() => expect(listCalls().at(-1)).toContain('sort=name_asc'));
  });
});

describe('Invite admin dialog', () => {
  const openInvite = async (user: ReturnType<typeof userEvent.setup>) => {
    await user.click(
      await screen.findByRole('button', { name: 'Invite admin' }),
    );
    return screen.findByRole('dialog', { name: 'Invite an admin' });
  };

  it('validates before sending: name, email and at least one section', async () => {
    serve([SELF]);
    const user = userEvent.setup();
    renderView();
    const dialog = await openInvite(user);

    await user.click(
      within(dialog).getByRole('button', { name: 'Send invitation' }),
    );

    expect(
      await within(dialog).findByText('Enter the person’s full name.'),
    ).toBeInTheDocument();
    expect(
      within(dialog).getByText('Enter the person’s email address.'),
    ).toBeInTheDocument();
    expect(
      within(dialog).getByText(
        'Choose at least one section for a Department Admin.',
      ),
    ).toBeInTheDocument();
    expect(api).not.toHaveBeenCalledWith('/admin/accounts', expect.anything());
  });

  it('sends a Media Department Admin invitation and confirms it', async () => {
    serve([SELF]);
    const user = userEvent.setup();
    renderView();
    const dialog = await openInvite(user);

    await user.type(within(dialog).getByLabelText('Full name'), 'Nora New');
    await user.type(
      within(dialog).getByLabelText('Email address'),
      'nora@example.org',
    );
    await user.click(await within(dialog).findByLabelText('Gallery'));
    await user.click(
      within(dialog).getByRole('button', { name: 'Send invitation' }),
    );

    await waitFor(() =>
      expect(api).toHaveBeenCalledWith('/admin/accounts', {
        method: 'POST',
        body: {
          fullName: 'Nora New',
          email: 'nora@example.org',
          roleCode: 'DEPARTMENT_ADMIN',
          scopes: ['GALLERY'],
        },
      }),
    );
    expect(await screen.findByText('Invitation sent')).toBeInTheDocument();
    // The toast is a non-modal dialog of its own, so the form dialog is found by name.
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Invite an admin' }),
      ).not.toBeInTheDocument(),
    );
  });

  it('sends no sections for a chapter-wide role and hides the section picker', async () => {
    serve([SELF]);
    const user = userEvent.setup();
    renderView();
    const dialog = await openInvite(user);

    await user.selectOptions(
      within(dialog).getByLabelText('Role'),
      'EXECUTIVE_ADMIN',
    );
    expect(
      within(dialog).queryByRole('group', { name: 'Sections' }),
    ).not.toBeInTheDocument();
    await user.type(within(dialog).getByLabelText('Full name'), 'Ezra Exec');
    await user.type(
      within(dialog).getByLabelText('Email address'),
      'ezra@example.org',
    );
    await user.click(
      within(dialog).getByRole('button', { name: 'Send invitation' }),
    );

    await waitFor(() =>
      expect(api).toHaveBeenCalledWith('/admin/accounts', {
        method: 'POST',
        body: {
          fullName: 'Ezra Exec',
          email: 'ezra@example.org',
          roleCode: 'EXECUTIVE_ADMIN',
        },
      }),
    );
  });

  it('shows the server’s plain-language reason when the invitation is refused', async () => {
    serve([SELF]);
    const reason =
      'This email address already has an account. Find the person in the list and give them a role there.';
    const base = api.getMockImplementation()!;
    api.mockImplementation(async (path, options) => {
      if (options?.method === 'POST') {
        throw new ApiError(409, {
          statusCode: 409,
          code: 'EMAIL_ALREADY_REGISTERED',
          message: reason,
          requestId: null,
        });
      }
      return base(path, options);
    });
    const user = userEvent.setup();
    renderView();
    const dialog = await openInvite(user);

    await user.selectOptions(
      within(dialog).getByLabelText('Role'),
      'SUPER_ADMIN',
    );
    await user.type(within(dialog).getByLabelText('Full name'), 'Mia Member');
    await user.type(
      within(dialog).getByLabelText('Email address'),
      'mia@example.org',
    );
    await user.click(
      within(dialog).getByRole('button', { name: 'Send invitation' }),
    );

    expect(await within(dialog).findByRole('alert')).toHaveTextContent(reason);
  });

  it('opens from the keyboard and closes with Escape', async () => {
    serve([SELF]);
    const user = userEvent.setup();
    renderView();
    const trigger = await screen.findByRole('button', { name: 'Invite admin' });

    trigger.focus();
    await user.keyboard('{Enter}');
    expect(
      await screen.findByRole('dialog', { name: 'Invite an admin' }),
    ).toBeInTheDocument();
    await user.keyboard('{Escape}');
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    );
    await waitFor(() => expect(trigger).toHaveFocus());
  });
});

describe('Manage access dialog', () => {
  const openManage = async (
    user: ReturnType<typeof userEvent.setup>,
    name: string,
  ) => {
    await user.click(
      await screen.findByRole('button', { name: `Manage access for ${name}` }),
    );
    return screen.findByRole('dialog', { name: `Access for ${name}` });
  };

  it('promotes a member to Executive Admin without sending sections', async () => {
    serve([MIA]);
    const user = userEvent.setup();
    renderView();
    const dialog = await openManage(user, 'Mia Member');

    expect(
      within(dialog).getByText('Member — no admin role.'),
    ).toBeInTheDocument();
    await user.selectOptions(
      within(dialog).getByLabelText('Role'),
      'EXECUTIVE_ADMIN',
    );
    await user.click(within(dialog).getByRole('button', { name: 'Add role' }));

    await waitFor(() =>
      expect(api).toHaveBeenCalledWith('/admin/accounts/mia/roles', {
        method: 'POST',
        body: { roleCode: 'EXECUTIVE_ADMIN' },
      }),
    );
    expect(await screen.findByText('Role added')).toBeInTheDocument();
  });

  it('asks for confirmation before removing a role, then removes it', async () => {
    serve([DAN]);
    const user = userEvent.setup();
    renderView();
    const dialog = await openManage(user, 'Dan Department');

    await user.click(
      within(dialog).getByRole('button', {
        name: 'Remove the Department Admin role from Dan Department',
      }),
    );
    const confirm = await screen.findByRole('alertdialog', {
      name: 'Remove the Department Admin role from Dan Department?',
    });
    expect(confirm).toHaveTextContent('Their sections are removed as well.');
    expect(api).not.toHaveBeenCalledWith(
      expect.stringContaining('/roles/'),
      expect.anything(),
    );

    await user.click(
      within(confirm).getByRole('button', { name: 'Remove role' }),
    );

    await waitFor(() =>
      expect(api).toHaveBeenCalledWith(
        '/admin/accounts/dan/roles/DEPARTMENT_ADMIN',
        {
          method: 'DELETE',
        },
      ),
    );
    expect(await screen.findByText('Role removed')).toBeInTheDocument();
  });

  it('explains why the last Super Admin cannot be removed', async () => {
    serve([SELF]);
    const reason =
      'This is the only Super Admin. Make someone else a Super Admin before removing this role.';
    const base = api.getMockImplementation()!;
    api.mockImplementation(async (path, options) => {
      if (options?.method === 'DELETE')
        throw conflict('LAST_SUPER_ADMIN', reason);
      return base(path, options);
    });
    const user = userEvent.setup();
    renderView();
    const dialog = await openManage(user, 'Sam Super');

    await user.click(
      within(dialog).getByRole('button', {
        name: 'Remove the Super Admin role from Sam Super',
      }),
    );
    const confirm = await screen.findByRole('alertdialog');
    expect(confirm).toHaveTextContent(
      'You will lose access to this page straight away.',
    );
    await user.click(
      within(confirm).getByRole('button', { name: 'Remove role' }),
    );

    expect(await within(confirm).findByRole('alert')).toHaveTextContent(reason);
  });

  it("saves a Department Admin's sections", async () => {
    serve([DAN]);
    const user = userEvent.setup();
    renderView();
    const dialog = await openManage(user, 'Dan Department');
    const sections = within(dialog).getAllByRole('group', {
      name: 'Sections',
    })[0];

    expect(await within(sections).findByLabelText('Gallery')).toBeChecked();
    const save = within(dialog).getByRole('button', { name: 'Save sections' });
    expect(save).toBeDisabled();

    await user.click(within(sections).getByLabelText('Events'));
    await user.click(save);

    await waitFor(() =>
      expect(api).toHaveBeenCalledWith('/admin/accounts/dan/scopes', {
        method: 'PUT',
        body: { scopes: ['EVENTS', 'GALLERY'] },
      }),
    );
  });

  it('will not save a Department Admin without sections', async () => {
    serve([DAN]);
    const user = userEvent.setup();
    renderView();
    const dialog = await openManage(user, 'Dan Department');
    const sections = within(dialog).getAllByRole('group', {
      name: 'Sections',
    })[0];

    await user.click(await within(sections).findByLabelText('Gallery'));
    await user.click(
      within(dialog).getByRole('button', { name: 'Save sections' }),
    );

    expect(
      await within(sections).findByText(
        'Choose at least one section for a Department Admin.',
      ),
    ).toBeInTheDocument();
    expect(api).not.toHaveBeenCalledWith(
      '/admin/accounts/dan/scopes',
      expect.anything(),
    );
  });
});
