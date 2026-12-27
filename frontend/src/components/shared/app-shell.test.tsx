import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CHAPTER_NAME } from '@/lib/site';
import { AppShell } from './app-shell';

// The Profile menu's logout is a Server Action and its name comes from the API; the shell tests
// need neither, only the menu's presence.
jest.mock('@/features/auth/actions/sign-out', () => ({ signOut: jest.fn() }));
jest.mock('@/features/auth/hooks/use-session', () => ({
  useSession: () => ({ isPending: true, data: undefined }),
}));

function renderShell(signedIn = false) {
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <AppShell signedIn={signedIn}>
        <button type="button">Page control</button>
      </AppShell>
    </QueryClientProvider>,
  );
}

describe('AppShell', () => {
  it('puts the skip link first in the tab order, pointing at <main>', async () => {
    const user = userEvent.setup();
    renderShell();

    await user.tab();

    const skipLink = screen.getByRole('link', { name: 'Skip to main content' });
    expect(skipLink).toHaveFocus();
    expect(skipLink).toHaveAttribute('href', '#main-content');
    expect(document.getElementById('main-content')).toBe(
      screen.getByRole('main'),
    );
  });

  it('reaches the home logo and the header control after the skip link, then the page content', async () => {
    const user = userEvent.setup();
    renderShell();

    await user.tab();
    await user.tab();
    expect(
      screen.getByRole('link', { name: `${CHAPTER_NAME} — home` }),
    ).toHaveFocus();
    await user.tab();
    expect(screen.getByRole('button', { name: /theme/ })).toHaveFocus();
    await user.tab();
    expect(screen.getByRole('link', { name: 'Join Us' })).toHaveFocus();
    await user.tab();
    expect(screen.getByRole('link', { name: 'Login' })).toHaveFocus();

    await user.tab();
    expect(screen.getByRole('button', { name: 'Page control' })).toHaveFocus();
  });

  it('renders one banner, one main and one contentinfo landmark', () => {
    renderShell();

    expect(screen.getAllByRole('banner')).toHaveLength(1);
    expect(screen.getAllByRole('main')).toHaveLength(1);
    expect(screen.getAllByRole('contentinfo')).toHaveLength(1);
  });

  it('shows the home logo and only Join Us and Login in the header when signed out and without menu items', () => {
    renderShell(false);

    const header = screen.getByRole('banner');
    expect(
      within(header).getByRole('img', { name: `${CHAPTER_NAME} — home` }),
    ).toBeInTheDocument();
    const links = within(header).getAllByRole('link');
    expect(links.map((link) => link.getAttribute('href'))).toEqual([
      '/',
      '/join',
      '/login',
    ]);
    expect(
      within(header).queryByRole('button', { name: /profile/i }),
    ).not.toBeInTheDocument();
  });

  it('shows the Profile menu instead of Login when signed in', () => {
    renderShell(true);

    const header = screen.getByRole('banner');
    expect(
      within(header).getByRole('button', { name: /profile/i }),
    ).toHaveAttribute('aria-haspopup', 'menu');
    expect(
      within(header).queryByRole('link', { name: 'Login' }),
    ).not.toBeInTheDocument();
  });

  it('shows the copyright line from the chapter name and no links in the footer', () => {
    renderShell();

    const footer = screen.getByRole('contentinfo');
    expect(footer).toHaveTextContent(
      `© ${new Date().getFullYear()} ${CHAPTER_NAME}`,
    );
    expect(within(footer).queryAllByRole('link')).toHaveLength(0);
  });

  it('renders the page inside <main>', () => {
    renderShell();

    expect(
      within(screen.getByRole('main')).getByRole('button', {
        name: 'Page control',
      }),
    ).toBeInTheDocument();
  });
});
