import { render, screen, within } from '@testing-library/react';
import type { NavItem } from '@/features/settings/types';
import { SiteFooter } from './site-footer';

const NAME = 'IEEE CS LU SB Chapter';

const COLUMNS: NavItem[] = [
  {
    id: 'chapter',
    label: 'Chapter',
    url: null,
    children: [{ id: 'home', label: 'Home', url: '/', children: [] }],
  },
  {
    id: 'empty-heading-is-filtered-by-api',
    label: 'Loose',
    url: '/loose',
    children: [],
  },
];

describe('SiteFooter', () => {
  it('degrades to the base row when nothing is configured', () => {
    render(<SiteFooter chapterName={NAME} settings={{}} items={[]} />);

    const footer = screen.getByRole('contentinfo');
    expect(within(footer).queryByRole('navigation')).not.toBeInTheDocument();
    expect(within(footer).queryByRole('heading')).not.toBeInTheDocument();
    expect(within(footer).getByRole('img', { name: NAME })).toBeInTheDocument();
    expect(
      within(footer).getByText(`© ${new Date().getFullYear()} ${NAME}`),
    ).toBeInTheDocument();
    // No Privacy Policy or Terms: those pages do not exist (NC-14).
    expect(within(footer).queryAllByRole('link')).toHaveLength(0);
  });

  it('renders footer columns from navigation and Contact from settings (FOOT-01)', () => {
    render(
      <SiteFooter
        chapterName={NAME}
        items={COLUMNS}
        settings={{
          'chapter.email': 'cs@example.org',
          'chapter.address': 'Ragibnagar',
          'chapter.location': 'Sylhet, Bangladesh',
          'chapter.github': 'https://github.com/example',
          'chapter.facebook': null,
          'footer.copyright':
            '© 2026 IEEE CS LU SB Chapter. All rights reserved.',
        }}
      />,
    );

    const nav = screen.getByRole('navigation', { name: 'Footer' });
    expect(
      within(nav).getByRole('heading', { name: 'Chapter' }),
    ).toBeInTheDocument();
    expect(within(nav).getByRole('link', { name: 'Home' })).toHaveAttribute(
      'href',
      '/',
    );
    expect(within(nav).getByRole('link', { name: 'Loose' })).toHaveAttribute(
      'href',
      '/loose',
    );

    expect(
      screen.getByRole('heading', { name: 'Contact' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'cs@example.org' }),
    ).toHaveAttribute('href', 'mailto:cs@example.org');
    expect(screen.getByRole('link', { name: 'GitHub' })).toHaveAttribute(
      'href',
      'https://github.com/example',
    );
    expect(
      screen.queryByRole('link', { name: 'Facebook' }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByText('Ragibnagar, Sylhet, Bangladesh'),
    ).toBeInTheDocument();
    expect(
      screen.getByText('© 2026 IEEE CS LU SB Chapter. All rights reserved.'),
    ).toBeInTheDocument();
  });
});
