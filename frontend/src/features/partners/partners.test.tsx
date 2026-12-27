import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { refreshPublicSite } from '@/features/settings/actions/refresh-public-site';
import { ApiError } from '@/lib/api/api-error';
import { browserApi } from '@/lib/api/browser-client';
import { PartnerShowcase } from './components/partner-showcase';
import { PartnersView } from './components/partners-view';
import { periodText } from './partner-text';
import { imageProblem } from '@/components/shared/image-field';
import { partnerSchema, toPartnerValues } from './schemas';
import type { AdminPartner, PublicPartner } from './types';

jest.mock('@/lib/api/browser-client', () => ({ browserApi: jest.fn() }));
jest.mock('@/features/settings/actions/refresh-public-site', () => ({
  refreshPublicSite: jest.fn().mockResolvedValue(undefined),
}));
const api = jest.mocked(browserApi);
jest.setTimeout(30_000);

const PUBLIC: PublicPartner = {
  slug: 'acme',
  name: 'Acme',
  type: 'INDUSTRY',
  logoUrl: null,
  website: 'https://www.acme.example/x',
  description: 'Makes everything.',
  startDate: '2024-01-15',
  endDate: null,
  isFeatured: false,
};
const admin = (over: Partial<AdminPartner> = {}): AdminPartner => ({
  ...PUBLIC,
  id: 'id-acme',
  isPast: false,
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
  deletedAt: null,
  ...over,
});

describe('PartnerShowcase', () => {
  it('groups current partners by type and lists past ones apart', () => {
    render(
      <PartnerShowcase
        data={{
          group: 'collaborations',
          current: [
            { type: 'COMMUNITY', partners: [{ ...PUBLIC, type: 'COMMUNITY' }] },
            {
              type: 'ACADEMIC',
              partners: [
                {
                  ...PUBLIC,
                  slug: 'uni',
                  name: 'Uni',
                  type: 'ACADEMIC',
                  website: null,
                  logoUrl: '/uni.webp',
                },
              ],
            },
          ],
          past: [
            { ...PUBLIC, slug: 'old', name: 'Old', endDate: '2025-03-01' },
          ],
        }}
      />,
    );
    expect(
      screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent),
    ).toEqual(['Community partners', 'Academic partners', 'Past partners']);
    const link = screen.getByRole('link');
    expect(link).toHaveAttribute('href', PUBLIC.website);
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    expect(link).toHaveAccessibleName(/^Acme .*opens in a new tab/);
    expect(screen.getByRole('img', { name: 'Uni logo' })).toBeInTheDocument();
    expect(screen.getByText('Jan 2024 – Mar 2025')).toBeInTheDocument();
  });

  it('says so when there is nothing to show', () => {
    render(
      <PartnerShowcase data={{ group: 'sponsors', current: [], past: [] }} />,
    );
    expect(screen.getByText('No sponsors to show yet.')).toBeInTheDocument();
  });
});

describe('rules', () => {
  it.each([
    ['2024-01-15', '2025-03-01', 'Jan 2024 – Mar 2025'],
    ['2024-01-15', null, 'Since Jan 2024'],
    [null, '2025-03-01', 'Until Mar 2025'],
    [null, null, null],
  ])('period %s to %s', (start, end, text) => {
    expect(periodText(start, end)).toBe(text);
  });

  it.each([
    [{ name: 'A' }, 'name'],
    [{ website: 'acme' }, 'website'],
    [{ website: 'javascript:alert(1)' }, 'website'],
    [{ startDate: '2025-01-02', endDate: '2025-01-01' }, 'endDate'],
  ])('rejects %j', (change, field) => {
    const result = partnerSchema.safeParse({
      ...toPartnerValues(admin(), 'INDUSTRY'),
      ...change,
    });
    expect(result.error?.issues.map(({ path }) => path[0])).toEqual([field]);
  });

  it('checks a logo before it is uploaded', () => {
    const file = (type: string, size: number) => {
      const made = new File(['x'], 'logo', { type });
      Object.defineProperty(made, 'size', { value: size });
      return made;
    };
    expect(imageProblem(file('image/png', 100), 2)).toBeNull();
    expect(imageProblem(file('image/svg+xml', 100), 2)).toMatch(/PNG, JPEG/);
    expect(imageProblem(file('image/png', 3_000_000), 2)).toMatch(/2 MB/);
  });
});

describe('PartnersView', () => {
  const show = (items: AdminPartner[], answer?: () => Promise<unknown>) => {
    api.mockImplementation((_path, options) =>
      options?.method
        ? (answer?.() ?? Promise.resolve(items[0]))
        : Promise.resolve({
            items,
            total: items.length,
            page: 1,
            pageSize: 20,
          }),
    );
    render(
      <QueryClientProvider
        client={
          new QueryClient({ defaultOptions: { queries: { retry: false } } })
        }
      >
        <PartnersView group="sponsors" />
      </QueryClientProvider>,
    );
  };
  const mutations = () =>
    api.mock.calls.filter(([, options]) => options?.method);

  beforeEach(() => jest.clearAllMocks());

  it('adds a sponsor, then uploads its logo, and refreshes the public page', async () => {
    URL.createObjectURL = jest.fn(() => 'blob:x');
    URL.revokeObjectURL = jest.fn();
    const user = userEvent.setup();
    show([admin()]);
    await user.click(screen.getByRole('button', { name: 'Add a sponsor' }));
    const form = within(await screen.findByRole('dialog'));
    await user.type(form.getByLabelText('Name'), 'Acme');
    await user.upload(
      form.getByLabelText('Logo'),
      new File(['x'], 'logo.png', { type: 'image/png' }),
    );
    expect(form.getByAltText('Logo preview')).toBeInTheDocument();
    await user.click(form.getByRole('button', { name: 'Add sponsor' }));

    await waitFor(() => expect(mutations()).toHaveLength(2));
    const [create, logo] = mutations();
    expect(create).toEqual([
      '/admin/partners',
      {
        method: 'POST',
        body: expect.objectContaining({
          name: 'Acme',
          type: 'INDUSTRY',
          website: null,
        }),
      },
    ]);
    expect(logo[0]).toBe('/admin/partners/id-acme/logo');
    expect(logo[1]?.body).toBeInstanceOf(FormData);
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Add a sponsor' }),
      ).toBeNull(),
    );
    expect(refreshPublicSite).toHaveBeenCalledWith('partners');
  });

  it('keeps the form open and explains a refusal', async () => {
    const user = userEvent.setup();
    show([], () =>
      Promise.reject(
        new ApiError(400, {
          code: 'VALIDATION_ERROR',
          details: [{ field: 'name', messages: ['Name is taken.'] }],
        }),
      ),
    );
    await user.click(screen.getByRole('button', { name: 'Add a sponsor' }));
    const form = within(await screen.findByRole('dialog'));
    await user.type(form.getByLabelText('Name'), 'Acme');
    await user.click(form.getByRole('button', { name: 'Add sponsor' }));
    expect(await form.findByText('Name is taken.')).toBeInTheDocument();
  });

  it('ends a partnership only after asking', async () => {
    const user = userEvent.setup();
    show([admin()]);
    await user.click(
      await screen.findByRole('button', {
        name: 'End the partnership with Acme',
      }),
    );
    expect(mutations()).toHaveLength(0);
    await user.click(
      await screen.findByRole('button', { name: 'End partnership' }),
    );
    await waitFor(() =>
      expect(mutations()[0][0]).toBe('/admin/partners/id-acme/archive'),
    );
  });

  it('moves a sponsor by button and announces it', async () => {
    const user = userEvent.setup();
    show([admin(), admin({ id: 'id-b', slug: 'b', name: 'Beta' })]);
    expect(
      await screen.findByRole('button', { name: 'Move Acme up' }),
    ).toBeDisabled();
    await user.click(screen.getByRole('button', { name: 'Move Beta up' }));
    expect(await screen.findByText('Beta moved up.')).toBeInTheDocument();
    expect(mutations()[0]).toEqual([
      '/admin/partners/id-b/move',
      { method: 'POST', body: { direction: 'up' } },
    ]);
  });

  it('offers only Restore for a removed sponsor', async () => {
    show([admin({ deletedAt: '2026-01-02T00:00:00Z' })]);
    expect(
      await screen.findByRole('button', { name: 'Restore Acme' }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Edit Acme' })).toBeNull();
  });

  it('tells an empty section from an empty search', async () => {
    const user = userEvent.setup();
    show([]);
    expect(await screen.findByText('No sponsors yet.')).toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText('Status'), 'past');
    expect(
      await screen.findByText('No sponsors match these filters.'),
    ).toBeInTheDocument();
  });
});
