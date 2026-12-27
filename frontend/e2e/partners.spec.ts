import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';

// Phase 12 (plan.md; ADR 0014). Needs the backend on API_BASE_URL with the seed applied, and a
// storage bucket. The journeys need E2E_ADMIN_* (Super Admin) and E2E_DEPT_ADMIN_* (Department
// Admin of SPONSORS only), dev/test accounts; what they add they remove again.
const ADMIN = [process.env.E2E_ADMIN_EMAIL, process.env.E2E_ADMIN_PASSWORD];
const DEPT = [
  process.env.E2E_DEPT_ADMIN_EMAIL,
  process.env.E2E_DEPT_ADMIN_PASSWORD,
];
const WCAG = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'];
const API = '/api/proxy/v1/admin/partners';
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFBQIAX8jx0gAAAABJRU5ErkJggg==',
  'base64',
);

test.use({ contextOptions: { reducedMotion: 'reduce' } });

async function expectNoAxeViolations(page: Page) {
  const results = await new AxeBuilder({ page }).withTags(WCAG).analyze();
  expect(results.violations).toEqual([]);
}

async function signIn(page: Page, [email, password]: (string | undefined)[]) {
  await page.goto('/login?next=/');
  await page.getByLabel('Email').fill(email!);
  await page.getByLabel('Password').fill(password!);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).toHaveURL('/', { timeout: 30_000 });
}

for (const path of ['/sponsors', '/collaborations']) {
  for (const width of [375, 1280]) {
    test(`${path} at ${width}px: no sideways scroll, axe clean`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 800 });
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth,
        ),
      ).toBe(true);
      await expectNoAxeViolations(page);
    });
  }
}

test('a sponsor added with a logo appears, ends, and leaves', async ({
  page,
}) => {
  test.skip(!ADMIN[0] || !ADMIN[1], 'E2E_ADMIN_* not set');
  test.setTimeout(120_000);
  await signIn(page, ADMIN);
  const name = `E2E Sponsor ${Date.now()}`;
  let id: string | undefined;
  try {
    await page.goto('/dashboard/sponsors');
    await expectNoAxeViolations(page);
    await page.getByRole('button', { name: 'Add a sponsor' }).click();
    const form = page.getByRole('dialog', { name: 'Add a sponsor' });
    await form.getByLabel('Name').fill(name);
    await form.getByLabel('Website').fill('https://example.org');
    await form
      .getByLabel('Logo')
      .setInputFiles({ name: 'l.png', mimeType: 'image/png', buffer: PNG });
    await expectNoAxeViolations(page);
    await form.getByRole('button', { name: 'Add sponsor' }).click();
    await expect(form).toBeHidden({ timeout: 30_000 });
    await expect(
      page.getByRole('cell', { name }).filter({ hasText: name }),
    ).toBeVisible();
    const list = await page.request.get(
      `${API}?group=sponsors&search=${encodeURIComponent(name)}`,
    );
    id = (await list.json()).items[0].id;

    await page.goto('/sponsors');
    const card = page.getByRole('link', { name });
    await expect(card).toHaveAttribute('rel', 'noopener noreferrer');
    await expect(
      card.getByRole('img', { name: `${name} logo` }),
    ).toHaveAttribute('src', /public-assets/);
    await expectNoAxeViolations(page);

    await page.goto('/dashboard/sponsors');
    await page
      .getByRole('button', { name: `End the partnership with ${name}` })
      .click();
    await page.getByRole('button', { name: 'End partnership' }).click();
    await expect(page.getByRole('alertdialog')).toBeHidden();
    await page.goto('/sponsors');
    await expect(
      page
        .locator('section')
        .filter({ has: page.getByRole('heading', { name: 'Past sponsors' }) })
        .getByText(name),
    ).toBeVisible();
  } finally {
    if (id) {
      const removed = await page.request.delete(`${API}/${id}`, {
        headers: { origin: new URL(page.url()).origin },
      });
      expect(removed.status()).toBe(204);
    }
  }
});

test('a Department Admin sees and opens only their own section', async ({
  page,
}) => {
  test.skip(!DEPT[0] || !DEPT[1], 'E2E_DEPT_ADMIN_* not set');
  await page.setViewportSize({ width: 1280, height: 800 });
  await signIn(page, DEPT);
  await page.goto('/dashboard/sponsors');
  const nav = page.getByRole('navigation', { name: 'Dashboard' });
  await expect(nav.getByRole('link', { name: 'Sponsors' })).toBeVisible();
  await expect(nav.getByRole('link', { name: 'Collaborations' })).toHaveCount(
    0,
  );
  // The status line is already out when a dashboard page streams, so the page itself is checked.
  await page.goto('/dashboard/collaborations');
  await expect(
    page.getByRole('heading', { name: 'You don’t have access to this page' }),
  ).toBeVisible();
});
