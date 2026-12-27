import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ApiError } from '@/lib/api/api-error';
import { browserApi } from '@/lib/api/browser-client';
import { ContactForm } from './components/contact-form';
import { ContactInboxView } from './components/contact-inbox-view';
import { PlaceMap } from './components/place-map';
import type { ContactMessage } from './types';

jest.mock('@/lib/api/browser-client', () => ({ browserApi: jest.fn() }));
const api = jest.mocked(browserApi);
jest.setTimeout(30_000);
beforeEach(() => jest.resetAllMocks());

describe('ContactForm', () => {
  const fill = async (user: ReturnType<typeof userEvent.setup>) => {
    await user.type(screen.getByLabelText('Your name'), 'Vera');
    await user.type(screen.getByLabelText('Email'), 'vera@example.org');
    await user.type(screen.getByLabelText('Subject'), 'Workshop');
    await user.type(screen.getByLabelText('Message'), 'When is the next one?');
    await user.click(screen.getByRole('button', { name: 'Send message' }));
  };

  it('sends the message and confirms it, moving focus to the confirmation', async () => {
    api.mockResolvedValue(null);
    const user = userEvent.setup();
    render(<ContactForm />);
    await fill(user);
    expect(
      await screen.findByRole('heading', {
        name: 'Your message is on its way',
      }),
    ).toHaveFocus();
    expect(api).toHaveBeenCalledWith('/contact', {
      method: 'POST',
      body: {
        name: 'Vera',
        email: 'vera@example.org',
        subject: 'Workshop',
        message: 'When is the next one?',
        extraInfo: '',
        elapsedMs: expect.any(Number),
      },
    });
    await user.click(
      screen.getByRole('button', { name: 'Write another message' }),
    );
    expect(screen.getByLabelText('Message')).toHaveValue('');
  });

  it('names every missing field beside it, sends nothing and focuses the first', async () => {
    const user = userEvent.setup();
    render(<ContactForm />);
    await user.click(screen.getByRole('button', { name: 'Send message' }));
    expect(await screen.findByText('Enter your name.')).toBeInTheDocument();
    expect(screen.getByLabelText('Your name')).toHaveFocus();
    expect(screen.getByLabelText('Message')).toHaveAccessibleDescription(
      'Write at least 10 characters.',
    );
    expect(api).not.toHaveBeenCalled();
  });

  it.each([
    [429, 'RATE_LIMITED', /Try again in ten minutes/],
    [422, 'SUBMITTED_TOO_FAST', /send your message again/],
    [502, 'API_UNREACHABLE', /Your text is still here/],
  ])('explains a %s and keeps the text', async (status, code, text) => {
    api.mockRejectedValue(new ApiError(status, { code }));
    const user = userEvent.setup();
    render(<ContactForm />);
    await fill(user);
    expect(await screen.findByRole('alert')).toHaveTextContent(text);
    expect(screen.getByLabelText('Message')).toHaveValue(
      'When is the next one?',
    );
  });
});

it('loads the map only when asked', async () => {
  const user = userEvent.setup();
  render(<PlaceMap place="Ragib Nagar, Sylhet" />);
  expect(screen.queryByTitle(/^Map of/)).toBeNull();
  await user.click(screen.getByRole('button', { name: 'Show the map' }));
  expect(screen.getByTitle('Map of Ragib Nagar, Sylhet')).toHaveAttribute(
    'src',
    'https://www.google.com/maps?q=Ragib%20Nagar%2C%20Sylhet&output=embed',
  );
});

describe('ContactInboxView', () => {
  const MESSAGE: ContactMessage = {
    id: 'm1',
    name: 'Vera',
    email: 'vera@example.org',
    subject: 'Workshop',
    message: '<img src=x onerror="alert(1)"> Hello',
    status: 'NEW',
    handledBy: null,
    handledAt: null,
    createdAt: '2026-12-01T10:00:00Z',
  };
  const show = (items: ContactMessage[]) => {
    api.mockImplementation((_path, options) =>
      Promise.resolve(
        options?.method === 'PATCH'
          ? {
              ...items[0],
              status: (options.body as { status: string }).status,
              handledBy: 'Erin',
              handledAt: '2026-12-02T10:00:00Z',
            }
          : { items, total: items.length, page: 1, pageSize: 20 },
      ),
    );
    render(
      <QueryClientProvider client={new QueryClient()}>
        <ContactInboxView />
      </QueryClientProvider>,
    );
  };

  it('opens a message as plain text and marks it read, then resolved', async () => {
    const user = userEvent.setup();
    show([MESSAGE]);
    await user.click(await screen.findByRole('button', { name: 'Workshop' }));
    const panel = within(await screen.findByRole('dialog'));
    expect(panel.getByText(MESSAGE.message)).toBeInTheDocument();
    expect(panel.queryByRole('img')).toBeNull();
    expect(await panel.findByText(/^Read, Erin/)).toBeInTheDocument();
    await user.click(panel.getByRole('button', { name: 'Mark as resolved' }));
    expect(await panel.findByText(/^Resolved, Erin/)).toBeInTheDocument();
    expect(panel.getByRole('link', { name: 'Reply by email' })).toHaveAttribute(
      'href',
      'mailto:vera@example.org?subject=Re%3A%20Workshop',
    );
  });

  it('filters by status and says when nothing matches', async () => {
    const user = userEvent.setup();
    show([]);
    expect(await screen.findByText('No messages yet.')).toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText('Status'), 'SPAM');
    await waitFor(() =>
      expect(api).toHaveBeenLastCalledWith(
        expect.stringContaining('status=SPAM'),
      ),
    );
    expect(
      await screen.findByText('No messages match these filters.'),
    ).toBeInTheDocument();
  });
});
