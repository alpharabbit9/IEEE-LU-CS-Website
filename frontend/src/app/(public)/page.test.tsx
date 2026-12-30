import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { getAboutContent } from '@/features/about/public-about';
import type { AboutContent } from '@/features/about/types';
import { getEventFilters, getEvents } from '@/features/events/public-events';
import type { EventCard } from '@/features/events/types';
import { getPublicMember } from '@/features/members/public-members';
import { getCommittee } from '@/features/organization/public-committee';
import { getPublicPartners } from '@/features/partners/public-partners';
import type { PublicPartner } from '@/features/partners/types';
import type { PublicMember } from '@/features/members/types';
import type { Committee } from '@/features/organization/types';
import { getHiddenSections } from '@/features/settings/home-sections';
import { getPublicSettings } from '@/features/settings/public-site';
import { getStatistics } from '@/features/statistics/public-statistics';
import HomePage from './page';

jest.mock('@/features/about/public-about');
jest.mock('@/features/events/public-events');
jest.mock('@/features/members/public-members');
jest.mock('@/features/organization/public-committee');
jest.mock('@/features/partners/public-partners');
jest.mock('@/features/settings/home-sections');
jest.mock('@/features/settings/public-site');
jest.mock('@/features/statistics/public-statistics');
jest.mock('@/lib/env', () => ({
  getServerEnv: () => ({ SITE_URL: 'https://chapter.example' }),
}));

const ABOUT: AboutContent = {
  intro: null,
  affiliation: null,
  university: null,
  mission: null,
  vision: null,
  objectives: null,
  activities: [
    {
      key: 'technical-workshops',
      title: 'Technical Workshops',
      description: null,
    },
    { key: 'networking', title: 'Networking', description: null },
  ],
};
const partner = (name: string, isFeatured: boolean): PublicPartner => ({
  slug: name.toLowerCase(),
  name,
  type: 'INDUSTRY',
  logoUrl: null,
  website: 'https://example.org',
  description: null,
  startDate: null,
  endDate: null,
  isFeatured,
});

async function show(
  about: Partial<AboutContent> | null,
  partners: PublicPartner[] | null,
  committee: Committee | 'unavailable' = 'unavailable',
) {
  jest
    .mocked(getPublicSettings)
    .mockResolvedValue({ 'chapter.name': 'Our chapter' });
  jest
    .mocked(getAboutContent)
    .mockResolvedValue(about && { ...ABOUT, ...about });
  jest.mocked(getPublicPartners).mockImplementation((group) =>
    Promise.resolve(
      partners && {
        group,
        current:
          group === 'sponsors' && partners.length > 0
            ? [{ type: 'INDUSTRY', partners }]
            : [],
        past: [],
      },
    ),
  );
  jest.mocked(getCommittee).mockResolvedValue(committee);
  render(await HomePage());
}
const headings = () =>
  screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent);

const EVENT: EventCard = {
  slug: 'rust-2026',
  title: 'Rust night',
  summary: null,
  category: { slug: 'workshop', name: 'Workshop' },
  bannerUrl: null,
  startAt: '2026-03-01T04:00:00.000Z',
  endAt: '2026-03-01T06:00:00.000Z',
  venue: 'Room 1',
  isOnline: false,
  status: 'COMPLETED',
};

beforeEach(() => {
  jest.mocked(getHiddenSections).mockResolvedValue([]);
});

describe('HomePage', () => {
  beforeEach(() => {
    jest.mocked(getEvents).mockResolvedValue(null);
    jest.mocked(getEventFilters).mockResolvedValue(null);
  });

  it('lists events with the most current first, and links the kinds of event (HOME-05)', async () => {
    const make = (title: string, status: EventCard['status']) => ({
      ...EVENT,
      title,
      slug: title.toLowerCase(),
      status,
    });
    const events = [
      make('Rust', 'COMPLETED'),
      make('Go', 'ONGOING'),
      make('Zig', 'UPCOMING'),
    ];
    jest.mocked(getEvents).mockImplementation(({ status }) =>
      Promise.resolve({
        items: events.filter((event) => event.status === status),
        nextCursor: null,
        total: 1,
      }),
    );
    jest.mocked(getEventFilters).mockResolvedValue({
      years: [2026],
      categories: [{ slug: 'workshop', name: 'Workshop', eventCount: 1 }],
    });
    await show({}, []);
    expect(
      screen
        .getAllByRole('link', { name: /Workshop, Room 1/ })
        .map((link) => link.getAttribute('href')),
    ).toEqual(['/events/go', '/events/zig', '/events/rust']);
    // On a narrow screen the first event is a picture with a caption instead of its row.
    expect(
      screen.getByRole('link', { name: /On now, 1 Mar, Room 1/ }),
    ).toHaveAttribute('href', '/events/go');
    await userEvent.click(screen.getByRole('button', { name: 'All events' }));
    expect(screen.getByRole('link', { name: 'Workshop' })).toHaveAttribute(
      'href',
      '/events?category=workshop',
    );
  });

  it('shows members, events hosted so far and years, but no number that is 0 (HOME-04)', async () => {
    jest.mocked(getStatistics).mockResolvedValueOnce([
      { key: 'MEMBERS', label: 'Active members', value: 1400 },
      { key: 'EVENTS', label: 'Events', value: 12 },
      { key: 'PROJECTS', label: 'Projects', value: 7 },
    ]);
    jest.mocked(getEvents).mockImplementation(({ status }) =>
      Promise.resolve({
        items: [],
        nextCursor: null,
        total: status === 'UPCOMING' ? 2 : 0,
      }),
    );
    await show(null, null);
    const cards = () =>
      within(screen.getByRole('region', { name: 'The chapter in numbers' }))
        .getAllByRole('definition')
        .map((one) => one.querySelector('.sr-only')!.textContent);
    expect(cards()).toEqual(['1,400', '10', '5+']);
    expect(screen.getByText('Events hosted')).toBeInTheDocument();
  });

  it('opens with what the chapter does and one way in, also for an empty chapter', async () => {
    await show({}, []);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      'Build software with other students at Leading University',
    );
    expect(screen.getByText(/^The Our chapter runs/)).toBeInTheDocument();
    const ways = screen.getAllByRole('link', { name: 'Apply to join' });
    expect(ways).toHaveLength(2);
    for (const way of ways) expect(way).toHaveAttribute('href', '/join');
    expect(headings()).toEqual([
      'What you can do here',
      'Our advisors',
      'Sponsors and collaborations',
      'Come and build with us',
    ]);
    expect(
      screen.getByText('No sponsors or partners to show yet.'),
    ).toBeInTheDocument();
    expect(screen.getByText('Technical Workshops')).toBeInTheDocument();
  });

  it('previews the first paragraph about the chapter and its featured partners', async () => {
    await show(
      { intro: '<p>First <b>words</b> &amp; so on.</p><p>More words.</p>' },
      [partner('Acme', true), partner('Other', false)],
    );
    expect(
      screen.getByRole('heading', { name: 'Who we are' }).nextElementSibling,
    ).toHaveTextContent(/^First words & so on\.$/);
    expect(
      screen.getByRole('link', { name: 'More about the chapter' }),
    ).toHaveAttribute('href', '/about');
    // The robot's licence asks for its source to be named.
    expect(screen.getByRole('link', { name: 'R4X Bot' })).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: /Acme.*new tab/ }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Other/ })).toBeNull();
  });

  it('shows all partners of a type while none is featured', async () => {
    await show({}, [partner('Acme', false), partner('Other', false)]);
    expect(screen.getByRole('link', { name: /Acme/ })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Other/ })).toBeInTheDocument();
  });

  it('leaves out a section that is switched off, and does not load it (ADM-07)', async () => {
    jest.mocked(getPublicPartners).mockClear();
    jest.mocked(getHiddenSections).mockResolvedValue(['PILLARS', 'PARTNERS']);
    await show({ intro: '<p>First <b>words</b> &amp; so on.</p>' }, [
      partner('Acme', true),
    ]);
    expect(screen.getByText('Who we are')).toBeInTheDocument();
    expect(screen.queryByText('What you can do here')).toBeNull();
    expect(screen.queryByText('Sponsors and collaborations')).toBeNull();
    expect(getPublicPartners).not.toHaveBeenCalled();
  });

  it('keeps the hero and the way to join when the API cannot be reached', async () => {
    await show(null, null);
    expect(headings()).toEqual(['Our advisors', 'Come and build with us']);
  });
});

it('shows the first four of the committee, linked where there is a profile (HOME-06)', async () => {
  const members = ['Ada', 'Ben', 'Cem', 'Dia', 'Eva'].map((name, index) => ({
    name,
    slug: index === 1 ? null : name.toLowerCase(),
    photoUrl: null,
    title: 'Executive Member',
    level: 4,
    team: null,
  }));
  jest.mocked(getPublicMember).mockImplementation((slug) =>
    Promise.resolve(
      slug === 'ada'
        ? ({
            links: [
              { type: 'GITHUB', url: 'https://github.com/ada' },
              { type: 'PORTFOLIO', url: 'https://ada.example.org' },
            ],
          } as PublicMember)
        : 'missing',
    ),
  );
  await show(null, null, {
    session: '2026-2027',
    isCurrent: true,
    members,
    sessions: ['2026-2027'],
  });
  expect(screen.getByRole('heading', { name: 'Our team' })).toBeVisible();
  expect(screen.getByRole('link', { name: 'Ada' })).toHaveAttribute(
    'href',
    '/members/ada',
  );
  // Only the profiles a member shows, and only the three kinds the card has a mark for.
  expect(
    screen
      .getAllByRole('link', { name: /on (Facebook|LinkedIn|GitHub)$/ })
      .map((link) => [
        link.getAttribute('aria-label'),
        link.getAttribute('href'),
      ]),
  ).toEqual([['Ada on GitHub', 'https://github.com/ada']]);
  expect(screen.getByText('Ben')).toBeVisible();
  expect(screen.queryByRole('link', { name: /Ben/ })).not.toBeInTheDocument();
  expect(screen.queryByText('Eva')).not.toBeInTheDocument();
});
