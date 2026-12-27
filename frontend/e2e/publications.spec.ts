import { expect, test } from '@playwright/test';
import {
  ADMIN,
  approve,
  expectSound,
  openInQueue,
  signIn,
  takeOff,
} from './helpers';

// Phase 36 (plan.md; ADR 0034). Needs the backend on API_BASE_URL with the seed applied and
// E2E_ADMIN_* (Super Admin), who is author and reviewer in turn.
test.use({ contextOptions: { reducedMotion: 'reduce' } });

for (const width of [375, 1280]) {
  test(`publications at ${width}px are sound and can be filtered`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/publications');
    await expect(
      page.getByRole('heading', { level: 1, name: 'Publications' }),
    ).toBeVisible();
    await expectSound(page);
    await page.goto('/publications?type=no-such-type');
    await expect(
      page.getByText('No publications match these filters.'),
    ).toBeVisible();
  });
}

test('returned, corrected, published; the PDF only after permission', async ({
  page,
  browser,
}) => {
  test.skip(!ADMIN[0] || !ADMIN[1], 'E2E_ADMIN_* not set');
  test.setTimeout(180_000);
  const title = `Test paper ${Date.now()}`;
  await signIn(page, '/me/submissions');
  await page.getByRole('link', { name: /^Add a publication/ }).click();
  await page.getByLabel('Title').fill(title);
  await page.getByLabel('Add someone else').fill('Outside Author');
  await page.keyboard.press('Enter');
  await page
    .getByRole('button', { name: 'Move Outside Author up' })
    .press('Enter');
  await page.getByLabel('Type').selectOption({ index: 1 });
  await page.getByLabel('Published on').fill('2026-02-01');
  await page.getByLabel('Where it appeared').fill('Example Journal');
  await page
    .getByLabel('Abstract')
    .fill('We show that a test can tell a story from start to end.');
  await page.getByLabel('PDF (optional)').setInputFiles({
    name: 'paper.pdf',
    mimeType: 'application/pdf',
    buffer: Buffer.from('%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF'),
  });
  await expectSound(page);
  await page.getByRole('button', { name: 'Submit for review' }).click();
  await expect(page).toHaveURL('/me/submissions');

  await openInQueue(page, title);
  await page.getByRole('button', { name: 'Start review' }).click();
  await page.getByRole('button', { name: 'Ask for changes' }).click();
  await page
    .getByLabel('What should change?')
    .fill('Please name the venue in full.');
  await page.getByRole('button', { name: 'Send back' }).click();
  await expect(
    page
      .getByRole('dialog', { name: title })
      .getByText('Please name the venue in full.'),
  ).toBeVisible();

  await page.goto('/me/submissions');
  const mine = page.getByRole('article').filter({ hasText: title });
  await expect(mine.getByText('Please name the venue in full.')).toBeVisible();
  await mine.getByRole('link', { name: /^Edit and resubmit/ }).click();
  await page
    .getByLabel('Where it appeared')
    .fill('Example Journal of Computing');
  await page.getByRole('button', { name: /^Submit/ }).click();
  await expect(page).toHaveURL('/me/submissions');

  await approve(page, title);
  try {
    const visitor = await (await browser.newContext()).newPage();
    const entry = visitor.getByRole('article').filter({ hasText: title });
    await visitor.goto('/publications');
    await expect(entry).toContainText('Outside Author, ');
    await expect(entry).toContainText('Example Journal of Computing');
    await expect(entry.getByRole('link', { name: /^PDF/ })).toHaveCount(0);
    const address = `/publications/${await entry.getAttribute('id')}/pdf`;
    expect((await visitor.request.get(address)).status()).toBe(404);

    await expectSound(page);
    await page
      .getByRole('switch', {
        name: 'The publisher allows us to share this PDF',
      })
      .click();
    await expect(
      page.getByText('Visitors can download the PDF', { exact: false }),
    ).toBeVisible();
    await visitor.reload();
    await expect(entry.getByRole('link', { name: /^PDF/ })).toBeVisible();
    const pdf = await visitor.request.get(address);
    expect(pdf.status()).toBe(200);
    expect((await pdf.body()).toString()).toContain('%PDF');
  } finally {
    await takeOff(page);
  }
});
