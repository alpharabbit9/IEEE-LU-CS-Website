import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';
import { ADMIN, signIn } from './helpers';

// plan.md Phase 44 (NFR-02): every page, light on a desktop and dark on a phone. Details, such as
// open dialogs, are checked by the tests of each feature. Records come from the example data.
const PUBLIC = [
  '/',
  '/about',
  '/achievements',
  '/alumni',
  '/collaborations',
  '/contact',
  '/events',
  '/gallery',
  '/history',
  '/innovations',
  '/join',
  '/members',
  '/posts',
  '/publications',
  '/sponsors',
  '/team',
  '/verify',
  '/verify/UNKNOWN-CODE',
  '/login',
  '/register',
  '/forgot-password',
  '/no-such-page',
];
/** Lists whose first record is opened as well. */
const DETAILS = ['/events', '/gallery', '/members', '/posts', '/team'];
const DASHBOARD = [
  '/dashboard',
  ...[
    'applications',
    'audit',
    'certificates',
    'certificates/issue',
    'collaborations',
    'committee',
    'contact-messages',
    'events',
    'events/categories',
    'events/new',
    'gallery',
    'history',
    'members',
    'members/new',
    'settings/about',
    'settings/admins',
    'settings/general',
    'settings/home',
    'settings/navigation',
    'settings/statistics',
    'sponsors',
    'submissions',
  ].map((page) => `/dashboard/${page}`),
  '/me',
  '/me/certificates',
  '/me/submissions',
  '/me/submissions/posts/new',
  '/me/submissions/projects/new',
  '/me/submissions/publications/new',
];

const LOOKS = [
  { name: 'light, desktop', colorScheme: 'light', width: 1280, height: 900 },
  { name: 'dark, phone', colorScheme: 'dark', width: 375, height: 800 },
] as const;

/** What is wrong with a page, in words. Still pages: reduced motion shows the end of every entrance. */
async function problems(page: Page, path: string): Promise<string[]> {
  await page.goto(path);
  await page.waitForLoadState('networkidle');
  const found = await page.evaluate(() => {
    const levels = [...document.querySelectorAll('h1,h2,h3,h4,h5,h6')].map(
      ({ tagName }) => Number(tagName[1]),
    );
    const root = document.documentElement;
    return {
      titles: levels.filter((level) => level === 1).length,
      skips: levels.some((level, i) => i > 0 && level > levels[i - 1] + 1),
      sideways: root.scrollWidth - window.innerWidth,
    };
  });
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();
  return [
    ...(found.titles === 1 ? [] : [`${found.titles} main headings`]),
    ...(found.skips ? ['a heading level is skipped'] : []),
    ...(found.sideways > 0 ? [`${found.sideways}px too wide`] : []),
    ...violations.map(
      ({ id, nodes }) => `${id}: ${nodes.map(({ html }) => html).join(' | ')}`,
    ),
  ].map((problem) => `${path}: ${problem.slice(0, 400)}`);
}

for (const { name, colorScheme, width, height } of LOOKS) {
  test.describe(name, () => {
    test.use({
      colorScheme,
      viewport: { width, height },
      contextOptions: { reducedMotion: 'reduce' },
    });

    test('public pages', async ({ page }) => {
      test.setTimeout(180_000);
      const all: string[] = [];
      const pages = [...PUBLIC];
      for (const list of DETAILS) {
        await page.goto(list);
        const link = page.locator(`main a[href^="${list}/"]`).first();
        const href = await link.getAttribute('href');
        if (href) pages.push(href);
      }
      for (const path of pages) all.push(...(await problems(page, path)));
      expect(all).toEqual([]);
    });

    test('dashboard and own pages', async ({ page }) => {
      test.skip(!ADMIN[0] || !ADMIN[1], 'E2E_ADMIN_* not set');
      test.setTimeout(180_000);
      await signIn(page, '/dashboard');
      const all: string[] = [];
      for (const path of DASHBOARD) all.push(...(await problems(page, path)));
      expect(all).toEqual([]);
    });
  });
}
