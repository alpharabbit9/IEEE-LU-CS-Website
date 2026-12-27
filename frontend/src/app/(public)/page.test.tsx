import { render, screen } from '@testing-library/react';
import { getAboutContent } from '@/features/about/public-about';
import type { AboutContent } from '@/features/about/types';
import { getAchievements } from '@/features/achievements/public-achievements';
import { getEventFilters, getEvents } from '@/features/events/public-events';
import type { EventCard } from '@/features/events/types';
import { getCommittee } from '@/features/organization/public-committee';
import { getPublicPartners } from '@/features/partners/public-partners';
import type { PublicPartner } from '@/features/partners/types';
import type { Committee } from '@/features/organization/types';
import { getHiddenSections } from '@/features/settings/home-sections';
import { getPublicSettings } from '@/features/settings/public-site';
import HomePage from './page';

jest.mock('@/features/about/public-about');
jest.mock('@/features/achievements/public-achievements');
jest.mock('@/features/events/public-events');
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
  jest.mocked(getAchievements).mockResolvedValue(null);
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

  it('shows events by status, starting with the most current ones (HOME-05)', async () => {
    jest.mocked(getEvents).mockImplementation(({ status }) =>
      Promise.resolve({
        items: status === 'COMPLETED' ? [EVENT] : [],
        nextCursor: null,
        total: 0,
      }),
    );
    jest.mocked(getEventFilters).mockResolvedValue({
      years: [2026],
      categories: [{ slug: 'workshop', name: 'Workshop', eventCount: 1 }],
    });
    await show({}, []);
    expect(screen.getAllByRole('tab').map((tab) => tab.textContent)).toEqual([
      'Completed',
    ]);
    expect(screen.getByRole('link', { name: /Rust night/ })).toHaveAttribute(
      'href',
      '/events/rust-2026',
    );
    // The strip holds a second copy for the loop; only one may be announced.
    expect(screen.getAllByRole('link', { name: 'Workshop' })).toHaveLength(1);
  });

  it('opens with the headline and both ways on, also for an empty chapter', async () => {
    await show({}, []);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      'Building the Next Generation of Computing Leaders',
    );
    expect(screen.getByText('Our chapter')).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Explore Chapter' }),
    ).toHaveAttribute('href', '/about');
    expect(screen.getAllByRole('link', { name: 'Join Us' })).toHaveLength(2);
    expect(headings()).toEqual([
      'Three good reasons to join',
      'Sponsors & collaborations',
      'Ready to become part of the chapter?',
    ]);
    expect(
      screen.getByText('No sponsors or partners to show yet.'),
    ).toBeInTheDocument();
    expect(screen.getByText('Technical Workshops')).toBeInTheDocument();
  });

  it('previews the first paragraph about the chapter and its featured partners', async () => {
    await show({ intro: '<p>First words.</p><p>More words.</p>' }, [
      partner('Acme', true),
      partner('Other', false),
    ]);
    expect(screen.getByText('First words.')).toBeInTheDocument();
    expect(screen.queryByText('More words.')).toBeNull();
    expect(
      screen.getByRole('link', { name: 'Learn more about the chapter' }),
    ).toHaveAttribute('href', '/about');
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
    await show({ intro: '<p>First words.</p>' }, [partner('Acme', true)]);
    expect(screen.getByText('First words.')).toBeInTheDocument();
    expect(screen.queryByText('Three good reasons to join')).toBeNull();
    expect(screen.queryByText('Sponsors & collaborations')).toBeNull();
    expect(getPublicPartners).not.toHaveBeenCalled();
  });

  it('keeps the hero and the way to join when the API cannot be reached', async () => {
    await show(null, null);
    expect(headings()).toEqual(['Ready to become part of the chapter?']);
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
  await show(null, null, {
    session: '2026-2027',
    isCurrent: true,
    members,
    sessions: ['2026-2027'],
  });
  expect(screen.getByRole('heading', { name: 'Our team' })).toBeVisible();
  expect(screen.getByRole('link', { name: /Ada/ })).toHaveAttribute(
    'href',
    '/members/ada',
  );
  expect(screen.getByText('Ben')).toBeVisible();
  expect(screen.queryByRole('link', { name: /Ben/ })).not.toBeInTheDocument();
  expect(screen.queryByText('Eva')).not.toBeInTheDocument();
});
