import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { usePathname } from 'next/navigation';
import type { NavItem } from '@/features/settings/types';
import { DesktopNav } from './desktop-nav';
import { MobileNav } from './mobile-nav';

jest.mock('next/navigation', () => ({ usePathname: jest.fn() }));
const pathname = jest.mocked(usePathname);

const link = (id: string, label: string, url: string): NavItem => ({
  id,
  label,
  url,
  children: [],
});

// The prd.md §4.1 shape: top-level links plus a "More" heading holding the rest.
const ITEMS: NavItem[] = [
  link('home', 'Home', '/'),
  link('events', 'Events', '/events'),
  {
    id: 'more',
    label: 'More',
    url: null,
    children: [
      link('history', 'History', '/history'),
      link('contact', 'Contact', '/contact'),
      link('ieee', 'IEEE', 'https://www.ieee.org'),
    ],
  },
];

beforeEach(() => pathname.mockReturnValue('/'));

describe('DesktopNav', () => {
  it('renders the header links and marks the current page (design.md §9)', () => {
    pathname.mockReturnValue('/events/hackathon-2026');
    render(<DesktopNav items={ITEMS} />);

    const nav = screen.getByRole('navigation', { name: 'Main' });
    expect(within(nav).getByRole('link', { name: 'Events' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(within(nav).getByRole('link', { name: 'Home' })).not.toHaveAttribute(
      'aria-current',
    );
  });

  it('renders nothing without items', () => {
    const { container } = render(<DesktopNav items={[]} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('opens More with the mouse and closes it with Escape, returning focus', async () => {
    const user = userEvent.setup();
    render(<DesktopNav items={ITEMS} />);
    const more = screen.getByRole('button', { name: 'More' });

    expect(more).toHaveAttribute('aria-expanded', 'false');
    expect(
      screen.queryByRole('link', { name: 'History' }),
    ).not.toBeInTheDocument();

    await user.click(more);
    expect(more).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('link', { name: 'History' })).toBeVisible();

    await user.keyboard('{Escape}');
    expect(more).toHaveAttribute('aria-expanded', 'false');
    expect(more).toHaveFocus();
  });

  it('is fully keyboard operable: ArrowDown opens and focuses, arrows wrap, Escape returns', async () => {
    const user = userEvent.setup();
    render(<DesktopNav items={ITEMS} />);
    const more = screen.getByRole('button', { name: 'More' });

    more.focus();
    await user.keyboard('{ArrowDown}');
    await waitFor(() =>
      expect(screen.getByRole('link', { name: 'History' })).toHaveFocus(),
    );
    await user.keyboard('{ArrowDown}');
    expect(screen.getByRole('link', { name: 'Contact' })).toHaveFocus();
    await user.keyboard('{ArrowUp}{ArrowUp}');
    expect(screen.getByRole('link', { name: 'IEEE' })).toHaveFocus();
    await user.keyboard('{Home}');
    expect(screen.getByRole('link', { name: 'History' })).toHaveFocus();

    await user.keyboard('{Escape}');
    expect(more).toHaveFocus();
    expect(more).toHaveAttribute('aria-expanded', 'false');
  });

  it('closes when focus leaves it', async () => {
    const user = userEvent.setup();
    render(
      <>
        <DesktopNav items={ITEMS} />
        <button type="button">Elsewhere</button>
      </>,
    );
    const more = screen.getByRole('button', { name: 'More' });
    await user.click(more);
    await user.click(screen.getByRole('button', { name: 'Elsewhere' }));
    expect(more).toHaveAttribute('aria-expanded', 'false');
  });

  it('underlines More when the current page is inside it', () => {
    pathname.mockReturnValue('/history');
    render(<DesktopNav items={ITEMS} />);
    expect(screen.getByRole('button', { name: 'More' }).className).toContain(
      'decoration-primary-500',
    );
  });

  it('uses plain anchors for external links', async () => {
    const user = userEvent.setup();
    render(<DesktopNav items={ITEMS} />);
    await user.click(screen.getByRole('button', { name: 'More' }));
    expect(screen.getByRole('link', { name: 'IEEE' })).toHaveAttribute(
      'rel',
      'noopener noreferrer',
    );
  });
});

describe('MobileNav', () => {
  it('opens a full-screen drawer with the same structure, traps focus, and closes with Escape', async () => {
    const user = userEvent.setup();
    render(
      <>
        <MobileNav items={ITEMS} />
        <button type="button">Behind</button>
      </>,
    );
    const trigger = screen.getByRole('button', { name: 'Open menu' });

    await user.click(trigger);
    const dialog = await screen.findByRole('dialog', { name: 'Menu' });
    const nav = within(dialog).getByRole('navigation', { name: 'Main' });
    expect(within(nav).getByRole('link', { name: 'Home' })).toBeInTheDocument();
    expect(within(nav).getByText('More')).toBeInTheDocument();
    expect(
      within(nav).getByRole('link', { name: 'History' }),
    ).toBeInTheDocument();
    expect(within(nav).getByRole('link', { name: 'Home' })).toHaveAttribute(
      'aria-current',
      'page',
    );

    // The page behind is hidden from assistive technology and never takes focus. Base UI's focus
    // guards send Tab back into the drawer in a browser; jsdom stops on a guard or on <body>.
    const outside = screen.getByRole('button', {
      name: 'Behind',
      hidden: true,
    });
    expect(outside.closest('[aria-hidden="true"], [inert]')).not.toBeNull();
    for (let i = 0; i < 8; i += 1) {
      await user.tab();
      const active = document.activeElement as HTMLElement;
      expect(active).not.toBe(outside);
      expect(active).not.toBe(trigger);
      expect(
        dialog.contains(active) ||
          active === document.body ||
          active.hasAttribute('data-base-ui-focus-guard'),
      ).toBe(true);
    }

    await user.keyboard('{Escape}');
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    );
    expect(trigger).toHaveFocus();
  });

  it('closes after following a link', async () => {
    const user = userEvent.setup();
    render(<MobileNav items={ITEMS} />);
    await user.click(screen.getByRole('button', { name: 'Open menu' }));
    const dialog = await screen.findByRole('dialog', { name: 'Menu' });
    await user.click(within(dialog).getByRole('link', { name: 'Events' }));
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    );
  });

  it('shows no menu button when there are no links', () => {
    render(<MobileNav items={[]} />);
    expect(
      screen.queryByRole('button', { name: 'Open menu' }),
    ).not.toBeInTheDocument();
  });
});
