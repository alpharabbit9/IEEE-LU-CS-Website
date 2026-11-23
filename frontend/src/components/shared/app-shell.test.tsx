import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CHAPTER_NAME } from '@/lib/site';
import { AppShell } from './app-shell';

function renderShell() {
  return render(
    <AppShell>
      <button type="button">Page control</button>
    </AppShell>,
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

  it('has no other focusable element before the page content', async () => {
    const user = userEvent.setup();
    renderShell();

    await user.tab();
    await user.tab();

    expect(screen.getByRole('button', { name: 'Page control' })).toHaveFocus();
  });

  it('renders one banner, one main and one contentinfo landmark', () => {
    renderShell();

    expect(screen.getAllByRole('banner')).toHaveLength(1);
    expect(screen.getAllByRole('main')).toHaveLength(1);
    expect(screen.getAllByRole('contentinfo')).toHaveLength(1);
  });

  it('shows the chapter logo with a text alternative and no links in the header', () => {
    renderShell();

    const header = screen.getByRole('banner');
    expect(
      within(header).getByRole('img', { name: CHAPTER_NAME }),
    ).toBeInTheDocument();
    expect(within(header).queryAllByRole('link')).toHaveLength(0);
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
