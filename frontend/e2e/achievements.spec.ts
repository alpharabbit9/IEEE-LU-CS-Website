import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';

// Phases 28 and 29 (plan.md; ADR 0028, 0029). Needs the backend on API_BASE_URL with the seed
// applied and E2E_ADMIN_* (Super Admin), who here is author and reviewer in turn. Every run takes
// its achievement off the website again.
const ADMIN = [process.env.E2E_ADMIN_EMAIL, process.env.E2E_ADMIN_PASSWORD];
const WCAG = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'];

test.use({ contextOptions: { reducedMotion: 'reduce' } });

async function expectSound(page: Page) {
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  const results = await new AxeBuilder({ page }).withTags(WCAG).analyze();
  expect(results.violations).toEqual([]);
}

for (const width of [375, 1280]) {
  test(`achievements at ${width}px are sound and can be filtered`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/achievements');
    await expect(
      page.getByRole('heading', { level: 1, name: 'Achievements' }),
    ).toBeVisible();
    await expectSound(page);
    await page.goto('/achievements?category=no-such-category');
    await expect(
      page.getByText('No achievements match these filters.'),
    ).toBeVisible();
  });
}

test('from a draft through a return to the website', async ({
  page,
  browser,
}) => {
  test.skip(!ADMIN[0] || !ADMIN[1], 'E2E_ADMIN_* not set');
  test.setTimeout(120_000);
  const title = `Test prize ${Date.now()}`;
  await page.goto('/login?next=/me/submissions');
  await page.getByLabel('Email').fill(ADMIN[0]!);
  await page.getByLabel('Password').fill(ADMIN[1]!);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).toHaveURL('/me/submissions', { timeout: 30_000 });

  await page.getByRole('button', { name: /^Add an achievement/ }).click();
  await page.getByLabel('Title').fill(title);
  await page.getByLabel('Category').selectOption({ label: 'Hackathon' });
  await page.getByLabel('Date').fill('2026-01-15');
  await page.getByLabel('Rank (optional)').fill('1st place');
  await page.getByLabel('Proof file (optional)').setInputFiles({
    name: 'proof.pdf',
    mimeType: 'application/pdf',
    buffer: Buffer.from('%PDF-1.4\n%%EOF'),
  });
  await expectSound(page);
  await page.getByRole('button', { name: 'Submit for review' }).click();
  const mine = page.getByRole('article').filter({ hasText: title });
  await expect(mine.getByText('Waiting for review')).toBeVisible();

  const openInQueue = async () => {
    await page.goto('/dashboard/submissions');
    await page.getByLabel('Title or author').fill(title);
    await page.getByRole('button', { name: title }).click();
  };
  await openInQueue();
  const proof = page.getByRole('link', { name: /Open the proof/ });
  const signed = (await proof.getAttribute('href'))!;
  // The link works, the same address without its signature does not.
  expect((await page.request.get(signed)).ok()).toBe(true);
  expect((await page.request.get(signed.split('?')[0])).ok()).toBe(false);
  await page.getByRole('button', { name: 'Start review' }).click();
  await page.getByRole('button', { name: 'Ask for changes' }).click();
  await page.getByLabel('What should change?').fill('Name the event.');
  await page.getByRole('button', { name: 'Send back' }).click();
  await expect(
    page.getByRole('dialog', { name: title }).getByText('Name the event.'),
  ).toBeVisible();
  await expectSound(page);

  await page.goto('/me/submissions');
  await page
    .getByRole('button', { name: /^Notifications, \d+ unread$/ })
    .click();
  await expect(
    page.getByText('Your submission needs changes').first(),
  ).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(mine.getByText('Name the event.')).toBeVisible();
  await mine.getByRole('button', { name: 'Edit and resubmit' }).click();
  await page
    .getByLabel('Competition or event (optional)')
    .fill('National Test Hackathon');
  await page.getByRole('button', { name: 'Submit for review' }).click();
  await expect(mine.getByText('Waiting for review')).toBeVisible();

  await openInQueue();
  await page.getByRole('button', { name: 'Start review' }).click();
  await page.getByRole('button', { name: 'Approve' }).click();
  await page.getByRole('button', { name: 'Approve and publish' }).click();
  await expect(
    page.getByRole('button', { name: 'Take off the website' }),
  ).toBeVisible();

  try {
    // A visitor, with no session at all.
    const visitor = await (await browser.newContext()).newPage();
    await visitor.goto('/achievements');
    const card = visitor.getByRole('article').filter({ hasText: title });
    await expect(card).toContainText('National Test Hackathon');
    expect(await visitor.content()).not.toContain('achievement-proofs');
    await visitor.goto('/achievements?year=2026&category=hackathon');
    await expect(card).toBeVisible();
    await card.getByRole('link').click();
    await expect(visitor).toHaveURL(/\/members\//);
    await expect(
      visitor.getByRole('heading', { name: `1st place: ${title}` }),
    ).toBeVisible();
    await expect(
      visitor.getByRole('listitem').filter({ hasText: 'Achievement ·' }),
    ).toContainText([title]);
    await visitor.goto('/');
    await expect(
      visitor.getByRole('heading', { name: 'What our members achieved' }),
    ).toBeVisible();
    await visitor.close();
  } finally {
    await page.getByRole('button', { name: 'Take off the website' }).click();
    await page
      .getByRole('alertdialog')
      .getByRole('button', { name: 'Take off the website' })
      .click();
    await expect(
      page.getByRole('button', { name: 'Publish again' }),
    ).toBeVisible();
  }
});
