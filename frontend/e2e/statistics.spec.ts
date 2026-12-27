import { expect, test } from '@playwright/test';
import { ADMIN, expectSound, signIn } from './helpers';

// plan.md Phase 40, ADR 0037.
const SECTION = { name: 'The chapter in numbers' };

for (const path of ['/', '/about']) {
  test(`${path} shows the numbers, with motion and without`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 700 });
    await page.goto(path);
    const numbers = page.getByRole('region', SECTION);
    const values = numbers.locator('[data-count-up]');
    await numbers.scrollIntoViewIfNeeded();
    const real = await numbers.locator('dd .sr-only').allTextContents();
    expect(real.length).toBeGreaterThan(0);
    await expect(values).toHaveText(real);

    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.reload();
    await expect(values).toHaveText(real);
    await expectSound(page);
  });
}

test('a Super Admin renames a number and Home follows', async ({ page }) => {
  test.skip(!ADMIN[0] || !ADMIN[1], 'E2E_ADMIN_* not set');
  await signIn(page, '/dashboard/settings/statistics');
  const label = page.getByLabel('Label for events');
  const before = await label.inputValue();
  await expectSound(page);
  const save = async (text: string) => {
    await page.goto('/dashboard/settings/statistics');
    await label.fill(text);
    await page.getByRole('button', { name: 'Save numbers' }).click();
    await expect(page.getByText('Numbers saved')).toBeVisible();
  };
  try {
    await save('Days together');
    await page.goto('/');
    await expect(
      page.getByRole('region', SECTION).getByText('Days together'),
    ).toBeVisible();
  } finally {
    await save(before);
  }
});
