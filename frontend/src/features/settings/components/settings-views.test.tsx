import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { ApiError } from '@/lib/api/api-error';
import { browserApi } from '@/lib/api/browser-client';
import { refreshPublicSite } from '../actions/refresh-public-site';
import type { AdminNavigation, AdminNavItem, AdminSetting } from '../types';
import { NavigationView } from './navigation-view';
import { SiteSettingsView } from './site-settings-view';

jest.mock('@/lib/api/browser-client', () => ({ browserApi: jest.fn() }));
jest.mock('../actions/refresh-public-site', () => ({
  refreshPublicSite: jest.fn().mockResolvedValue(undefined),
}));
const api = jest.mocked(browserApi);
const refresh = jest.mocked(refreshPublicSite);

function renderWithClient(ui: ReactNode) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>{ui}</QueryClientProvider>,
  );
}

const setting = (
  key: string,
  extra: Partial<AdminSetting> = {},
): AdminSetting => ({
  key,
  value: null,
  description: key,
  kind: 'text',
  maxLength: 200,
  isPublic: true,
  isRequired: false,
  updatedAt: null,
  ...extra,
});

const SETTINGS = [
  setting('chapter.name', { value: 'IEEE CS LU', isRequired: true }),
  setting('chapter.email', { kind: 'email', maxLength: 254 }),
  setting('chapter.address', { value: 'Old address', maxLength: 500 }),
];

afterEach(() => jest.clearAllMocks());

describe('SiteSettingsView', () => {
  beforeEach(() => {
    api.mockImplementation(async (_path, options = {}) => {
      if (options.method === 'PATCH') return { items: SETTINGS };
      return { items: SETTINGS };
    });
  });

  it('shows the settings grouped with plain labels', async () => {
    renderWithClient(<SiteSettingsView />);
    expect(await screen.findByLabelText('Chapter name')).toHaveValue(
      'IEEE CS LU',
    );
    expect(screen.getByRole('group', { name: 'Contact' })).toBeInTheDocument();
    expect(screen.getByLabelText('Postal address')).toHaveValue('Old address');
  });

  it('validates before sending', async () => {
    const user = userEvent.setup();
    renderWithClient(<SiteSettingsView />);
    await user.type(
      await screen.findByLabelText('Contact email'),
      'not-an-email',
    );
    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(await screen.findByText(/valid email address/)).toBeInTheDocument();
    expect(screen.getByLabelText('Contact email')).toHaveAttribute(
      'aria-invalid',
      'true',
    );
    expect(api).not.toHaveBeenCalledWith(
      '/admin/settings',
      expect.objectContaining({ method: 'PATCH' }),
    );
  });

  it('sends only the changed keys, clears an emptied one, and refreshes the public pages', async () => {
    const user = userEvent.setup();
    renderWithClient(<SiteSettingsView />);
    await user.type(
      await screen.findByLabelText('Contact email'),
      'cs@example.org',
    );
    await user.clear(screen.getByLabelText('Postal address'));
    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    await waitFor(() =>
      expect(api).toHaveBeenCalledWith('/admin/settings', {
        method: 'PATCH',
        body: {
          values: {
            'chapter.email': 'cs@example.org',
            'chapter.address': null,
          },
        },
      }),
    );
    await waitFor(() => expect(refresh).toHaveBeenCalledWith('settings'));
    expect(await screen.findByText('Settings saved')).toBeInTheDocument();
  });

  it('puts the API field errors on the fields', async () => {
    const user = userEvent.setup();
    api.mockImplementation(async (_path, options = {}) => {
      if (options.method === 'PATCH') {
        throw new ApiError(400, {
          statusCode: 400,
          code: 'VALIDATION_ERROR',
          message: 'Validation failed',
          details: [
            {
              field: 'values.chapter.email',
              messages: ['Enter a valid email address.'],
            },
          ],
          requestId: null,
        });
      }
      return { items: SETTINGS };
    });
    renderWithClient(<SiteSettingsView />);
    await user.type(
      await screen.findByLabelText('Contact email'),
      'cs@example.org',
    );
    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(
      await screen.findByText('Check the highlighted fields.'),
    ).toBeInTheDocument();
    expect(
      screen.getByText('Enter a valid email address.'),
    ).toBeInTheDocument();
    expect(refresh).not.toHaveBeenCalled();
  });
});

const nav = (
  id: string,
  label: string,
  url: string | null,
  children: AdminNavItem[] = [],
): AdminNavItem => ({
  id,
  location: 'HEADER',
  label,
  url,
  displayOrder: 0,
  isVisible: true,
  requiredPermission: null,
  updatedAt: '2026-12-01T00:00:00.000Z',
  children,
});

describe('NavigationView', () => {
  const HEADER: AdminNavigation = {
    location: 'HEADER',
    items: [
      nav('home', 'Home', '/'),
      nav('more', 'More', null, [nav('history', 'History', '/history')]),
    ],
  };

  beforeEach(() => {
    api.mockImplementation(async (path) =>
      path.includes('FOOTER') ? { location: 'FOOTER', items: [] } : HEADER,
    );
  });

  it('lists the header links with their groups, and shows an empty footer', async () => {
    const user = userEvent.setup();
    renderWithClient(<NavigationView />);

    expect(await screen.findByText('Home')).toBeInTheDocument();
    expect(screen.getByText('Group heading, no link')).toBeInTheDocument();
    const group = screen.getByRole('list', { name: 'Links inside “More”' });
    expect(within(group).getByText('History')).toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: 'Footer' }));
    expect(
      await screen.findByText('This menu has no links yet.'),
    ).toBeInTheDocument();
  });

  it('reorders with accessible Move buttons and refreshes the public pages', async () => {
    const user = userEvent.setup();
    renderWithClient(<NavigationView />);
    const up = await screen.findByRole('button', { name: 'Move “Home” up' });
    expect(up).toBeDisabled();

    await user.click(screen.getByRole('button', { name: 'Move “Home” down' }));
    await waitFor(() =>
      expect(api).toHaveBeenCalledWith('/admin/navigation/order', {
        method: 'PUT',
        body: {
          location: 'HEADER',
          parentId: null,
          orderedIds: ['more', 'home'],
        },
      }),
    );
    await waitFor(() => expect(refresh).toHaveBeenCalledWith('navigation'));
    expect(await screen.findByText('“Home” moved down.')).toBeInTheDocument();
  });

  it('hides a link', async () => {
    const user = userEvent.setup();
    renderWithClient(<NavigationView />);
    await user.click(
      await screen.findByRole('button', { name: 'Hide “History”' }),
    );
    await waitFor(() =>
      expect(api).toHaveBeenCalledWith('/admin/navigation/history', {
        method: 'PATCH',
        body: { isVisible: false },
      }),
    );
  });

  it('adds a link inside a group', async () => {
    const user = userEvent.setup();
    renderWithClient(<NavigationView />);
    await user.click(await screen.findByRole('button', { name: 'Add link' }));
    const dialog = await screen.findByRole('dialog', { name: 'Add a link' });
    await user.type(within(dialog).getByLabelText('Text'), 'Contact');
    await user.selectOptions(within(dialog).getByLabelText('Place in'), 'more');
    await user.click(within(dialog).getByRole('button', { name: 'Add link' }));
    expect(
      await within(dialog).findByText(
        'A link inside a group needs an address.',
      ),
    ).toBeInTheDocument();

    await user.type(within(dialog).getByLabelText('Address'), '/contact');
    await user.click(within(dialog).getByRole('button', { name: 'Add link' }));
    await waitFor(() =>
      expect(api).toHaveBeenCalledWith('/admin/navigation', {
        method: 'POST',
        body: {
          location: 'HEADER',
          label: 'Contact',
          url: '/contact',
          parentId: 'more',
          isVisible: true,
        },
      }),
    );
  });

  it('shows the API reason when a group cannot be deleted', async () => {
    const user = userEvent.setup();
    api.mockImplementation(async (path, options = {}) => {
      if (options.method === 'DELETE') {
        throw new ApiError(422, {
          statusCode: 422,
          code: 'NAVIGATION_ITEM_HAS_CHILDREN',
          message: 'This item still has sub-items.',
          requestId: null,
        });
      }
      return path.includes('FOOTER')
        ? { location: 'FOOTER', items: [] }
        : HEADER;
    });
    renderWithClient(<NavigationView />);
    await user.click(
      await screen.findByRole('button', { name: 'Delete “More”' }),
    );
    const dialog = await screen.findByRole('alertdialog');
    await user.click(
      within(dialog).getByRole('button', { name: 'Delete link' }),
    );
    expect(
      await within(dialog).findByText('This item still has sub-items.'),
    ).toBeInTheDocument();
  });
});
