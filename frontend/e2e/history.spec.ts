import { expect, test } from '@playwright/test';
import { ADMIN, expectSound, signIn } from './helpers';

// plan.md Phase 39. The demo entries have to be loaded (`npm run demo:load` in backend).
const YEAR = /^\d{4}$/;

for (const width of [375, 1280]) {
  test(`the timeline at ${width}px runs from the first year on`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/history');
    const years = (
      await page
        .getByRole('main')
        .getByRole('heading', { level: 2, name: YEAR })
        .allTextContents()
    ).map(Number);
    expect(years.length).toBeGreaterThan(2);
    expect(years).toEqual([...years].sort((a, b) => a - b));
    await expectSound(page);
    await page
      .getByRole('link', { name: /^Event: / })
      .first()
      .click();
    await expect(page).toHaveURL(/\/events\//);
  });
}

test.describe('without scripts', () => {
  test.use({ javaScriptEnabled: false });
  test('everything is there to read', async ({ page }) => {
    await page.goto('/history');
    const main = page.getByRole('main');
    await expect(
      main.getByRole('heading', { level: 2, name: YEAR }).first(),
    ).toBeVisible();
    const entries = main.getByRole('article');
    expect(await entries.count()).toBeGreaterThan(3);
    for (const entry of await entries.all()) {
      await expect(entry).toBeVisible();
      await expect(entry).toHaveCSS('opacity', '1');
    }
  });
});

test('the keyboard walks along the timeline', async ({ page }) => {
  await page.goto('/history');
  const year = page.getByRole('navigation', { name: 'Jump to a year' });
  const last = year.getByRole('link').last();
  const label = await last.textContent();
  await last.focus();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(new RegExp(`#year-${label}$`));
  await expect(
    page.getByRole('heading', { level: 2, name: label! }),
  ).toBeInViewport();
  await page.keyboard.press('Tab');
  const focused = await page.evaluate(() => {
    const { activeElement } = document;
    return activeElement?.closest('li')?.closest('main') !== null
      ? activeElement?.getAttribute('href')
      : null;
  });
  expect(focused).toMatch(
    /^\/(events|team|innovations|achievements|publications)/,
  );
});

test('an entry is added, linked, removed and restored', async ({ page }) => {
  test.skip(!ADMIN[0] || !ADMIN[1], 'E2E_ADMIN_* not set');
  test.setTimeout(90_000);
  const title = `Test moment ${Date.now()}`;
  await signIn(page, '/dashboard/history');
  await expect(page.getByRole('region', { name: 'Entries' })).toBeVisible();
  await expectSound(page);

  await page.getByRole('button', { name: 'Add an entry' }).click();
  const dialog = page.getByRole('dialog', { name: 'Add an entry' });
  await dialog.getByLabel('Title').fill(title);
  await dialog.getByLabel('Date').fill('1999-05-01');
  await dialog.getByLabel('Find an event').fill('linux');
  await dialog.getByRole('listbox').getByRole('option').first().click();
  await expect(
    dialog.getByRole('button', { name: /^Remove the link to/ }),
  ).toBeVisible();
  await expectSound(page);
  await dialog.getByRole('button', { name: 'Add entry' }).click();
  await expect(dialog).toBeHidden();

  const entry = page.getByRole('article').filter({ hasText: title });
  await page.goto('/history');
  await expect(entry.getByRole('link', { name: /^Event: / })).toBeVisible();
  await expect(
    page.getByRole('heading', { level: 2, name: '1999' }),
  ).toBeVisible();

  await page.goto('/dashboard/history');
  await page.getByLabel('Words or year').fill(title);
  await page.getByRole('button', { name: `Remove ${title}` }).click();
  await page.getByRole('button', { name: 'Remove entry' }).click();
  await expect(page.getByText('No entries match these filters.')).toBeVisible();
  await page.goto('/history');
  await expect(entry).toHaveCount(0);

  await page.goto('/dashboard/history');
  await page.getByLabel('Show').selectOption('removed');
  await page.getByRole('button', { name: `Restore ${title}` }).click();
  await page.getByLabel('Show').selectOption('current');
  await page.getByLabel('Words or year').fill(title);
  // Leave the timeline as it was.
  await page.getByRole('button', { name: `Remove ${title}` }).click();
  await page.getByRole('button', { name: 'Remove entry' }).click();
  await expect(page.getByText('No entries match these filters.')).toBeVisible();
});
