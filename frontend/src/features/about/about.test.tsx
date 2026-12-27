import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { normaliseLink } from '@/components/shared/rich-text-toolbar';
import { refreshPublicSite } from '@/features/settings/actions/refresh-public-site';
import { ApiError } from '@/lib/api/api-error';
import { browserApi } from '@/lib/api/browser-client';
import { AboutEditorView } from './components/about-editor-view';
import { AboutSections } from './components/about-sections';
import { plainLength } from './schemas';
import type { AboutContent, AdminAboutContent } from './types';

jest.mock('@/lib/api/browser-client', () => ({ browserApi: jest.fn() }));
jest.mock('@/features/settings/actions/refresh-public-site', () => ({
  refreshPublicSite: jest.fn().mockResolvedValue(undefined),
}));
const api = jest.mocked(browserApi);

const EMPTY: AboutContent = {
  intro: null,
  affiliation: null,
  university: null,
  mission: null,
  vision: null,
  objectives: null,
  activities: [
    { key: 'seminars', title: 'Seminars', description: null },
    { key: 'research', title: 'Research', description: 'Reading groups.' },
  ],
};

describe('AboutSections', () => {
  it('shows only What we do while nothing is written', () => {
    render(<AboutSections content={EMPTY} />);
    expect(
      screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent),
    ).toEqual(['What we do']);
    expect(screen.getByText('Reading groups.')).toBeInTheDocument();
  });

  it('shows each written section as formatted text', () => {
    render(
      <AboutSections
        content={{
          ...EMPTY,
          mission: '<p>We <strong>teach</strong>.</p>',
          university: '<p>In Sylhet.</p>',
        }}
      />,
    );
    expect(screen.getByRole('heading', { name: 'Our mission' })).toBeVisible();
    expect(screen.getByText('teach').tagName).toBe('STRONG');
    expect(
      screen.getByRole('heading', { name: 'Leading University' }),
    ).toBeVisible();
    expect(screen.queryByText('Our vision')).toBeNull();
    expect(screen.queryByText('IEEE Computer Society')).toBeNull();
  });
});

describe('normaliseLink', () => {
  it.each([
    ['ieee.org', 'https://ieee.org/'],
    ['http://ieee.org/x', 'http://ieee.org/x'],
    ['cs@example.org', 'mailto:cs@example.org'],
    ['javascript:alert(1)', null],
    ['data:text/html,x', null],
    ['two words', null],
    ['', null],
  ])('%s → %s', (input, expected) => {
    expect(normaliseLink(input)).toBe(expected);
  });
});

it('plainLength counts text, not markup', () => {
  expect(plainLength('<p>ab</p><p>c&amp;d</p>')).toBe(6);
});

// Six rich-text editors mount in every case, which is slow in jsdom on a busy machine.
jest.setTimeout(30_000);

describe('AboutEditorView', () => {
  const SAVED: AdminAboutContent = {
    ...EMPTY,
    intro: '<p>Hello there</p>',
    updatedAt: null,
  };

  const open = async () => {
    render(
      <QueryClientProvider
        client={
          new QueryClient({ defaultOptions: { queries: { retry: false } } })
        }
      >
        <AboutEditorView />
      </QueryClientProvider>,
    );
    return screen.findByRole('textbox', { name: 'Who we are' });
  };

  beforeEach(() => {
    jest.clearAllMocks();
    api.mockResolvedValue(SAVED);
  });

  it('loads the text into labelled editors with one Tab stop per toolbar', async () => {
    const user = userEvent.setup();
    expect(await open()).toHaveTextContent('Hello there');
    const toolbar = screen.getByRole('toolbar', {
      name: 'Formatting: Who we are',
    });
    const buttons = within(toolbar).getAllByRole('button');
    expect(buttons.filter((b) => b.tabIndex === 0)).toHaveLength(1);

    buttons[0].focus();
    await user.keyboard('{ArrowRight}');
    expect(
      within(toolbar).getByRole('button', { name: 'Italic' }),
    ).toHaveFocus();
    await user.keyboard('{End}');
    expect(within(toolbar).getByRole('button', { name: 'Link' })).toHaveFocus();
  });

  it('previews unsaved text, saves it, and refreshes the public page', async () => {
    const user = userEvent.setup();
    await open();
    const save = screen.getByRole('button', { name: 'Save changes' });
    expect(save).toBeDisabled();

    await user.type(screen.getByLabelText('Seminars'), 'Monthly talks.');
    expect(screen.getByText('You have unsaved changes.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Preview' }));
    const preview = screen.getByRole('region', { name: 'Preview' });
    expect(within(preview).getByText('Monthly talks.')).toBeInTheDocument();

    await user.click(save);
    await waitFor(() =>
      expect(api).toHaveBeenCalledWith('/admin/settings/about', {
        method: 'PUT',
        body: {
          intro: '<p>Hello there</p>',
          affiliation: null,
          university: null,
          mission: null,
          vision: null,
          objectives: null,
          activities: [
            { key: 'seminars', description: 'Monthly talks.' },
            { key: 'research', description: 'Reading groups.' },
          ],
        },
      }),
    );
    await waitFor(() =>
      expect(refreshPublicSite).toHaveBeenCalledWith('about'),
    );
  });

  it('keeps the text and explains a failed save', async () => {
    const user = userEvent.setup();
    await open();
    await user.type(screen.getByLabelText('Seminars'), 'Talks');
    api.mockRejectedValue(new ApiError(500, null));
    await user.click(screen.getByRole('button', { name: 'Save changes' }));
    expect(
      await screen.findByText('Something went wrong. Try again.'),
    ).toBeInTheDocument();
    expect(screen.getByLabelText('Seminars')).toHaveValue('Talks');
    expect(refreshPublicSite).not.toHaveBeenCalled();
  });
});
