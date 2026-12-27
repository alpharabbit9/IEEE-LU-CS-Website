import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';

// Phases 18 and 19 (plan.md; ADR 0020). Needs the backend on API_BASE_URL with the seed applied.
// The journeys need E2E_ADMIN_* (Super Admin), E2E_MEMBER_* (a plain, active member) and
// E2E_DEPT_ADMIN_* (Department Admin), dev/test accounts; what they add they remove again.
const ADMIN = [process.env.E2E_ADMIN_EMAIL, process.env.E2E_ADMIN_PASSWORD];
const MEMBER = [process.env.E2E_MEMBER_EMAIL, process.env.E2E_MEMBER_PASSWORD];
const DEPT = [
  process.env.E2E_DEPT_ADMIN_EMAIL,
  process.env.E2E_DEPT_ADMIN_PASSWORD,
];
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

async function signIn(page: Page, [email, password]: (string | undefined)[]) {
  await page.goto('/login?next=/');
  await page.getByLabel('Email').fill(email!);
  await page.getByLabel('Password').fill(password!);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).toHaveURL('/', { timeout: 30_000 });
}

for (const width of [375, 1280]) {
  test(`/members at ${width}px: sound, and filters live in the address`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/members');
    await expect(
      page.getByRole('heading', { level: 1, name: 'Members' }),
    ).toBeVisible();
    await expectSound(page);
    await page.getByLabel('Name').fill('zzz-nobody');
    await page.getByRole('button', { name: 'Search' }).click();
    await expect(page).toHaveURL(/search=zzz-nobody/);
    await expect(page.getByText('No members match this search.')).toBeVisible();
    await page.getByRole('link', { name: 'Clear' }).click();
    await expect(page).toHaveURL('/members');
  });
}

test('an unknown profile is a 404', async ({ page }) => {
  const response = await page.goto('/members/nobody-with-this-name');
  expect(response?.status()).toBe(404);
});

test('an admin adds, edits, retires, removes and restores a member', async ({
  page,
}) => {
  test.skip(!ADMIN[0] || !ADMIN[1], 'E2E_ADMIN_* not set');
  test.setTimeout(120_000);
  await signIn(page, ADMIN);
  const name = `Test Person ${Date.now()}`;
  let id = '';
  try {
    await page.goto('/dashboard/members');
    await expect(page.getByRole('region', { name: 'Members' })).toBeVisible();
    await expectSound(page);
    await page.getByRole('link', { name: 'Add a member' }).click();
    await page.getByLabel('Full name').fill(name);
    await page.getByLabel('Batch').fill('54');
    await expectSound(page);
    await page.getByRole('button', { name: 'Add member' }).click();
    await expect(page).toHaveURL(/\/dashboard\/members\/[0-9a-f-]{36}$/);
    id = page.url().split('/').pop()!;

    await page.getByLabel('Department').fill('CSE');
    await page.getByRole('button', { name: 'Save changes' }).click();
    await expect(page.getByText('Changes saved').first()).toBeVisible();
    await expectSound(page);

    const publicPage = await page
      .getByRole('link', { name: 'View public page' })
      .getAttribute('href');
    await page.goto(`/members?search=${encodeURIComponent(name)}`);
    await page.getByRole('link', { name }).click();
    await expect(page).toHaveURL(publicPage!);
    await expect(
      page.getByText('IEEE CS Member', { exact: true }),
    ).toBeVisible();
    await expectSound(page);

    await page.goto(`/dashboard/members/${id}`);
    await page.getByRole('button', { name: 'Change status' }).click();
    const dialog = page.getByRole('dialog');
    await dialog.getByLabel('Status').selectOption('ALUMNI');
    await dialog.getByLabel('Alumni since').fill('2025-06-01');
    await expectSound(page);
    await dialog.getByRole('button', { name: 'Save status' }).click();
    await expect(page.getByText('Active → Alumni')).toBeVisible();

    // Alumni leave the directory but keep their page (MEM-03, ALU-02).
    await page.goto(`/members?search=${encodeURIComponent(name)}`);
    await expect(page.getByText('No members match this search.')).toBeVisible();
    await page.goto(publicPage!);
    await expect(
      page.getByRole('main').getByText('Alumni', { exact: true }),
    ).toBeVisible();

    await page.goto(`/dashboard/members/${id}`);
    await page.getByRole('button', { name: 'Remove', exact: true }).click();
    await page.getByRole('button', { name: 'Remove member' }).click();
    await expect(
      page.getByRole('button', { name: 'Restore member' }),
    ).toBeVisible();
    expect((await page.goto(publicPage!))?.status()).toBe(404);
    await page.goto(`/dashboard/members/${id}`);
    await page.getByRole('button', { name: 'Restore member' }).click();
    await expect(
      page.getByRole('button', { name: 'Change status' }),
    ).toBeVisible();
  } finally {
    if (id) {
      await page.request.delete(`/api/proxy/v1/admin/members/${id}`, {
        headers: { Origin: new URL(page.url()).origin },
      });
    }
  }
});

test('a member decides whether their email is public', async ({
  page,
  browser,
}) => {
  test.skip(!MEMBER[0] || !MEMBER[1], 'E2E_MEMBER_* not set');
  test.setTimeout(90_000);
  await signIn(page, MEMBER);
  await page.getByRole('button', { name: 'Profile' }).click();
  await page.getByRole('menuitem', { name: 'My Profile' }).click();
  await expect(page).toHaveURL('/me');
  await expectSound(page);
  const href = await page
    .getByRole('main')
    .getByRole('link', { name: 'public profile' })
    .getAttribute('href');
  const visitor = await browser.newContext();
  const email = page.getByRole('switch', { name: 'Show email' });
  // The whole response, not only what is visible: a hidden value must not be sent at all.
  const isSent = async () =>
    (await (await visitor.request.get(new URL(href!, page.url()).href)).text())
      .toLowerCase()
      .includes(MEMBER[0]!.toLowerCase());
  const save = async () => {
    await page.getByRole('button', { name: 'Save profile' }).click();
    await expect(page.getByText('Profile saved').first()).toBeVisible();
    await page.reload();
  };

  if (await email.isChecked()) {
    await email.click();
    await save();
  }
  expect(await isSent()).toBe(false);
  await email.click();
  await save();
  expect(await isSent()).toBe(true);
  await email.click();
  await save();
  expect(await isSent()).toBe(false);
  await visitor.close();
});

test('a Department Admin gets the 403 page', async ({ page }) => {
  test.skip(!DEPT[0] || !DEPT[1], 'E2E_DEPT_ADMIN_* not set');
  await signIn(page, DEPT);
  await page.goto('/dashboard/members');
  await expect(
    page.getByRole('heading', { level: 1, name: 'Members' }),
  ).toHaveCount(0);
  await expect(page.getByText('403')).toBeVisible();
});
