import { expect, test } from '@playwright/test';
import { ADMIN, expectSound, signIn } from './helpers';

// plan.md Phase 41, ADR 0038. Every section is switched off and back on; what Home says is compared.
const HEADINGS = [
  /What you can do here/,
  /^Events$/,
  /^Our team$/,
  /^Sponsors and collaborations$/,
];

test('a Super Admin switches sections of Home off and on', async ({ page }) => {
  test.skip(!ADMIN[0] || !ADMIN[1], 'E2E_ADMIN_* not set');
  test.setTimeout(60_000);
  await signIn(page, '/dashboard/settings/home');
  await expect(page.getByRole('switch')).toHaveCount(7);
  await expectSound(page);
  const toggle = async () => {
    await page.goto('/dashboard/settings/home');
    await expect(page.getByRole('switch')).toHaveCount(7);
    for (const one of await page.getByRole('switch').all()) await one.click();
    await page.getByRole('button', { name: 'Save Home page' }).click();
    await expect(page.getByText('Home page saved')).toBeVisible();
    await page.goto('/');
  };

  await toggle();
  try {
    // Only the advisors and the closing call are left under the hero.
    await expect(page.locator('main h2')).toHaveText([
      /Our advisors/,
      /Come and build with us/,
    ]);
    await expectSound(page);
  } finally {
    await toggle();
  }
  await expect(
    page.getByRole('group', { name: 'The chapter in numbers' }),
  ).toHaveCount(1);
  for (const heading of HEADINGS) {
    await expect(
      page.getByRole('heading', { level: 2, name: heading }),
    ).toHaveCount(1);
  }
});

test('the Overview shows its four widgets to an admin of the whole chapter', async ({
  page,
}) => {
  test.skip(!ADMIN[0] || !ADMIN[1], 'E2E_ADMIN_* not set');
  await signIn(page, '/dashboard');
  for (const name of [
    'Pending applications',
    'Pending submissions',
    'Upcoming events',
    'Recent activity',
  ]) {
    await expect(page.getByRole('region', { name })).toBeVisible();
  }
  await expectSound(page);
});
