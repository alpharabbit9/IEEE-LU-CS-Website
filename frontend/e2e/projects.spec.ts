import { expect, test } from '@playwright/test';
import { ADMIN, approve, expectSound, signIn, takeOff } from './helpers';

// Phase 35 (plan.md; ADR 0033). Needs the backend on API_BASE_URL with the seed applied and
// E2E_ADMIN_* (Super Admin), who is author and reviewer in turn.
test.use({ contextOptions: { reducedMotion: 'reduce' } });

for (const width of [375, 1280]) {
  test(`innovations at ${width}px are sound and can be filtered`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/innovations');
    await expect(
      page.getByRole('heading', { level: 1, name: 'Innovations' }),
    ).toBeVisible();
    await expectSound(page);
    await page.goto('/innovations?category=no-such-category');
    await expect(
      page.getByText('No projects match these filters.'),
    ).toBeVisible();
  });
}

test('a team project, from the form to Home and the profile', async ({
  page,
  browser,
}) => {
  test.skip(!ADMIN[0] || !ADMIN[1], 'E2E_ADMIN_* not set');
  test.setTimeout(150_000);
  const title = `Test project ${Date.now()}`;
  await signIn(page, '/me/submissions');
  await page.getByRole('link', { name: /^Show a project/ }).click();
  await page.getByLabel('Title').fill(title);
  await page.getByLabel('Summary').fill('Counts the free seats of a lab.');
  await page.getByLabel('Category').selectOption({ label: 'Hardware' });
  await page.getByLabel('Finished (optional)').fill('2026-02-01');
  await page.getByLabel('Add someone else').fill('Outside Helper');
  await page.keyboard.press('Enter');
  await page.getByLabel('What Outside Helper did').fill('Soldering');
  await page.getByLabel('Built with (optional)').fill('Arduino');
  await page.keyboard.press('Enter');
  await expectSound(page);

  // Ends before it starts: refused next to the field, and nothing is lost.
  await page.getByLabel('Started').fill('2026-03-01');
  await page.getByRole('button', { name: 'Submit for review' }).click();
  await expect(page.getByText('It ends before it starts.')).toBeVisible();
  await page.getByLabel('Started').fill('2026-01-01');
  await page.getByRole('button', { name: 'Submit for review' }).click();
  await expect(page).toHaveURL('/me/submissions');

  await approve(page, title);
  await expectSound(page);
  try {
    const visitor = await (await browser.newContext()).newPage();
    await visitor.goto('/');
    await expect(
      visitor.getByRole('heading', { name: 'Built by our members' }),
    ).toBeVisible();
    await expect(visitor.getByRole('heading', { name: title })).toBeVisible();
    await visitor
      .getByRole('link', { name: 'Explore Member Showcase' })
      .click();
    const card = visitor.getByRole('article').filter({ hasText: title });
    await expect(card.getByText('Soldering')).toBeVisible();
    await expect(card.getByText('January 2026 to February 2026')).toBeVisible();
    await card.getByRole('listitem').getByRole('link').first().click();
    await expect(visitor.getByRole('heading', { name: title })).toBeVisible();
  } finally {
    await takeOff(page);
  }
});
