import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { browserApi } from '@/lib/api/browser-client';
import { HistoryView } from './components/admin/history-view';
import { Timeline } from './components/public/timeline';
import { linkHref } from './links';
import type { AdminEntry, HistoryYear } from './types';

jest.mock('@/lib/api/browser-client', () => ({ browserApi: jest.fn() }));
const api = browserApi as jest.MockedFunction<typeof browserApi>;

const entry: AdminEntry = {
  id: 'e1',
  title: 'The chapter begins',
  description: null,
  entryDate: '2021-04-12',
  imageUrl: null,
  deletedAt: null,
  links: [{ kind: 'EVENT', id: 'ev', title: 'Launch', isPublic: false }],
};

describe('Timeline', () => {
  const years: HistoryYear[] = [
    {
      year: 2021,
      sessions: ['2021-2022'],
      entries: [
        {
          ...entry,
          links: [
            {
              kind: 'EVENT',
              title: 'Launch',
              key: 'launch-2021',
              member: null,
            },
          ],
        },
      ],
    },
    { year: 2023, sessions: ['2023-2024'], entries: [] },
  ];

  it('shows years in order, each with its committee and entries', () => {
    render(<Timeline years={years} />);
    expect(
      screen
        .getAllByRole('heading', { level: 2 })
        .map(({ textContent }) => textContent),
    ).toEqual(['2021', '2023']);
    expect(screen.getByText('12 April 2021')).toBeVisible();
    expect(screen.getByRole('link', { name: 'Event: Launch' })).toHaveAttribute(
      'href',
      '/events/launch-2021',
    );
    expect(
      screen.getByRole('link', { name: 'Committee: 2023-2024' }),
    ).toHaveAttribute('href', '/team/2023-2024');
  });

  it('leads to the record in the list of its member', () => {
    const at = { title: 'x', key: 'k', member: 'ada' };
    expect(linkHref({ kind: 'PROJECT', ...at })).toBe(
      '/innovations?member=ada#k',
    );
    expect(linkHref({ kind: 'PUBLICATION', ...at })).toBe(
      '/publications?author=ada#k',
    );
    expect(linkHref({ kind: 'ACHIEVEMENT', ...at })).toBe(
      '/achievements?member=ada#k',
    );
  });
});

describe('HistoryView', () => {
  const open = () =>
    render(
      <QueryClientProvider client={new QueryClient()}>
        <HistoryView />
      </QueryClientProvider>,
    );
  const calls = (method: string) =>
    api.mock.calls.filter(([, options]) => options?.method === method);

  beforeEach(() => {
    api.mockReset();
    api.mockImplementation(async (path, options) => {
      if (options?.method === 'POST' && path.endsWith('/image')) {
        throw new Error('offline');
      }
      if (options?.method) return entry;
      if (path.includes('link-options')) {
        return [{ id: 'p1', title: 'Robot arm', year: 2022 }];
      }
      return { items: [entry], total: 1, page: 1, pageSize: 20 };
    });
  });

  it('says which linked record visitors cannot see', async () => {
    open();
    const row = (await screen.findByText('The chapter begins')).closest('tr')!;
    expect(within(row).getByText('Not public')).toBeVisible();
  });

  it('asks for a title and a date before it sends anything', async () => {
    open();
    await userEvent.click(screen.getByRole('button', { name: 'Add an entry' }));
    await userEvent.click(screen.getByRole('button', { name: 'Add entry' }));
    expect(await screen.findByText('Enter a title.')).toBeVisible();
    expect(screen.getByText('Choose a date from 1950 on.')).toBeVisible();
    expect(calls('POST')).toHaveLength(0);
  });

  it('links a record, and does not add the entry twice after a failed picture', async () => {
    URL.createObjectURL = jest.fn(() => 'blob:x');
    URL.revokeObjectURL = jest.fn();
    open();
    await userEvent.click(screen.getByRole('button', { name: 'Add an entry' }));
    await userEvent.type(screen.getByLabelText('Title'), 'A robot');
    await userEvent.type(screen.getByLabelText('Date'), '2022-05-01');
    await userEvent.selectOptions(
      screen.getByLabelText('Kind of record'),
      'Project',
    );
    await userEvent.type(screen.getByLabelText('Find a project'), 'robot');
    await userEvent.click(
      await screen.findByRole('option', { name: /Robot arm/ }),
    );
    await userEvent.upload(
      screen.getByLabelText('Picture'),
      new File(['x'], 'a.png', { type: 'image/png' }),
    );
    const submit = screen.getByRole('button', { name: 'Add entry' });
    await userEvent.click(submit);
    expect(await screen.findByText(/Something went wrong/)).toBeVisible();
    await waitFor(() => expect(submit).toBeEnabled());
    await userEvent.click(submit);
    await waitFor(() => expect(calls('PATCH')).toHaveLength(1));
    const created = calls('POST').filter(([path]) => path === '/admin/history');
    expect(created).toHaveLength(1);
    expect(created[0][1]?.body).toMatchObject({
      title: 'A robot',
      entryDate: '2022-05-01',
      projectId: 'p1',
      eventId: null,
    });
  });
});
