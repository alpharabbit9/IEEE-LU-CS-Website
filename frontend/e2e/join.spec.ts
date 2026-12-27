import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';

// Phase 15 (plan.md; ADR 0017). The whole journey needs a Super Admin in E2E_ADMIN_* and
// E2E_INVITES_URL, an address that answers `?email=` with the `{ token_hash }` of the invitation
// (a local Supabase stand-in; never a real project). It leaves its member in the test database.
const ADMIN_EMAIL = process.env.E2E_ADMIN_EMAIL;
const ADMIN_PASSWORD = process.env.E2E_ADMIN_PASSWORD;
const INVITES_URL = process.env.E2E_INVITES_URL;
const WCAG = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'];

test.use({ contextOptions: { reducedMotion: 'reduce' } });

/** Each test is a visitor of its own, so the five-applications limit never carries over. */
test.beforeEach(async ({ page }) => {
  const part = () => Math.floor(Math.random() * 254) + 1;
  await page.setExtraHTTPHeaders({
    'x-forwarded-for': `10.${part()}.${part()}.${part()}`,
  });
});

async function expectNoAxeViolations(page: Page) {
  const results = await new AxeBuilder({ page }).withTags(WCAG).analyze();
  expect(results.violations).toEqual([]);
}

async function signIn(
  page: Page,
  email: string,
  password: string,
  next: string,
) {
  await page.goto(`/login?next=${next}`);
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).toHaveURL(next, { timeout: 30_000 });
}

for (const width of [375, 1280]) {
  test(`/join at ${width}px: errors by the fields, no sideways scroll, axe clean`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/join');
    await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
    await expectNoAxeViolations(page);
    await page.getByRole('button', { name: 'Send application' }).click();
    await expect(page.getByLabel('Full name')).toBeFocused();
    await expect(page.getByText('Enter your full name.')).toBeVisible();
    await expectNoAxeViolations(page);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true);
  });
}

test('from application to signed-in member', async ({ page, browser }) => {
  test.skip(
    !ADMIN_EMAIL || !ADMIN_PASSWORD || !INVITES_URL,
    'E2E_ADMIN_* or E2E_INVITES_URL not set',
  );
  test.setTimeout(120_000);
  const stamp = Date.now();
  const name = `E2E Applicant ${stamp}`;
  const email = `e2e-${stamp}@example.org`;

  await page.goto('/join');
  await page.getByLabel('Full name').fill(name);
  await page.getByRole('textbox', { name: 'Email' }).fill(email);
  await page.getByLabel('Phone').fill('+880 1700-000000');
  await page.getByLabel('Student ID').fill(`E2E-${stamp}`);
  await page.getByLabel('Department').fill('CSE');
  await page.getByLabel('Batch').fill('62');
  await page.getByLabel('Your interests').fill('Browser tests');
  await page
    .getByLabel('Why do you want to join?')
    .fill('To see the whole journey work from end to end.');
  await page.waitForTimeout(3_100); // faster than this counts as a script
  await page.getByRole('button', { name: 'Send application' }).click();
  await expect(
    page.getByRole('heading', { name: 'We received your application' }),
  ).toBeFocused();
  await expectNoAxeViolations(page);

  const adminContext = await browser.newContext({ reducedMotion: 'reduce' });
  const admin = await adminContext.newPage();
  await signIn(admin, ADMIN_EMAIL!, ADMIN_PASSWORD!, '/dashboard');
  await expect(
    admin.getByRole('heading', { name: 'Pending applications' }),
  ).toBeVisible();
  await admin.goto('/dashboard/applications');
  await admin.getByLabel('Name, email or student ID').fill(email);
  await admin.getByRole('button', { name }).click();
  const panel = admin.getByRole('dialog', { name });
  await expect(panel.getByText('+880 1700-000000')).toBeVisible();
  await expectNoAxeViolations(admin);
  await panel.getByRole('button', { name: 'Start review' }).click();
  await panel.getByRole('button', { name: 'Approve' }).click();
  await admin.getByRole('button', { name: 'Approve and invite' }).click();
  await expect(panel.getByText('Approved', { exact: true })).toBeVisible();
  await adminContext.close();

  const invitation = await page.request.get(
    `${INVITES_URL}?email=${encodeURIComponent(email)}`,
  );
  const { token_hash } = (await invitation.json()) as { token_hash: string };
  await page.goto(
    `/auth/callback?token_hash=${token_hash}&type=invite&next=/set-password`,
  );
  await expect(page).toHaveURL('/set-password');
  const password = crypto.randomUUID();
  const fields = page.locator('input[type="password"]');
  await fields.first().fill(password);
  await fields.last().fill(password);
  await page.getByRole('button', { name: 'Set password' }).click();
  await expect(page.locator('input[type="password"]')).toHaveCount(0);

  const memberContext = await browser.newContext();
  const member = await memberContext.newPage();
  await signIn(member, email, password, '/');
  await expect(member.getByRole('button', { name: /profile/i })).toBeVisible();
  const dashboard = await member.goto('/dashboard');
  expect(dashboard?.status()).toBe(403);
  await memberContext.close();
});
