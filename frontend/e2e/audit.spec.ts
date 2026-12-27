import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';

// Phase 07 (plan.md): the activity log and the Overview's Recent activity through the real stack.
// Needs the backend on API_BASE_URL and the Supabase dev project. Read-only: it changes nothing.
// E2E_ADMIN_*: an Executive Admin or Super Admin dev account (frontend/.env.example).
const ADMIN_EMAIL = process.env.E2E_ADMIN_EMAIL;
const ADMIN_PASSWORD = process.env.E2E_ADMIN_PASSWORD;

const WCAG = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'];
const PAGE = '/dashboard/audit';

async function expectNoAxeViolations(page: Page) {
  const results = await new AxeBuilder({ page }).withTags(WCAG).analyze();
  expect(results.violations).toEqual([]);
}

async function signIn(page: Page, email: string, password: string) {
  await page.goto('/login?next=/');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).toHaveURL('/', { timeout: 15_000 });
}

test.describe('signed out', () => {
  test(`${PAGE} sends visitors to sign in`, async ({ page }) => {
    await page.goto(PAGE);
    await expect(page).toHaveURL(`/login?next=${encodeURIComponent(PAGE)}`);
  });

  test('the audit API refuses anonymous calls', async ({ request }) => {
    const response = await request.get('/api/proxy/v1/admin/audit-logs');
    expect(response.status()).toBe(401);
  });
});

test.describe('Executive Admin and above (ADM-06)', () => {
  test.skip(
    !ADMIN_EMAIL || !ADMIN_PASSWORD,
    'Set E2E_ADMIN_EMAIL and E2E_ADMIN_PASSWORD to a dev Executive or Super Admin account.',
  );

  test('reads the activity log, filters it and opens an entry', async ({
    page,
  }) => {
    await signIn(page, ADMIN_EMAIL!, ADMIN_PASSWORD!);
    await page.goto('/dashboard');
    await page
      .getByRole('navigation', { name: 'Dashboard' })
      .getByRole('link', { name: 'Activity log' })
      .click();
    await expect(page).toHaveURL(PAGE);
    await expect(
      page.getByRole('heading', { level: 1, name: 'Activity log' }),
    ).toBeVisible();

    // Role assignments exist in every dev database that has a Super Admin (Phases 03–06).
    await page.getByLabel('What happened').selectOption('ROLE_ASSIGN');
    const sentence = page
      .getByRole('region', { name: 'Activity log' })
      .getByRole('button', { name: /^Gave .+ role$/ })
      .first();
    await expect(sentence).toBeVisible();
    await expectNoAxeViolations(page);

    await sentence.click();
    const panel = page.getByRole('dialog');
    await expect(panel.getByText('What changed')).toBeVisible();
    await expect(panel).toContainText('Role:');
    await expect(panel).not.toContainText('{');
    await expectNoAxeViolations(page);

    await page.keyboard.press('Escape');
    await expect(panel).toBeHidden();
    await expect(sentence).toBeFocused();
  });

  test('the Overview shows Recent activity with a link to the log (ADM-02)', async ({
    page,
  }) => {
    await signIn(page, ADMIN_EMAIL!, ADMIN_PASSWORD!);
    await page.goto('/dashboard');
    const widget = page.getByRole('region', { name: 'Recent activity' });
    await expect(widget.getByRole('listitem').first()).toBeVisible();
    await expectNoAxeViolations(page);
    await widget.getByRole('link', { name: 'View all activity' }).click();
    await expect(page).toHaveURL(PAGE);
  });
});
