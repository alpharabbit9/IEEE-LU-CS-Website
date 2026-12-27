import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';

// Phase 05 (plan.md; ADR 0007). Needs the backend on API_BASE_URL and the Supabase dev project from
// .env.local. Dev/test credentials only:
// - E2E_ADMIN_EMAIL / E2E_ADMIN_PASSWORD: an account holding an admin role;
// - E2E_MEMBER_EMAIL / E2E_MEMBER_PASSWORD: a MEMBER-only account (skipped if it holds an admin role).
const ADMIN_EMAIL = process.env.E2E_ADMIN_EMAIL;
const ADMIN_PASSWORD = process.env.E2E_ADMIN_PASSWORD;
const MEMBER_EMAIL = process.env.E2E_MEMBER_EMAIL;
const MEMBER_PASSWORD = process.env.E2E_MEMBER_PASSWORD;

const ADMIN_ROLES = ['DEPARTMENT_ADMIN', 'EXECUTIVE_ADMIN', 'SUPER_ADMIN'];
const WCAG = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'];
const NOINDEX = 'noindex, nofollow';

async function expectNoAxeViolations(page: Page) {
  const results = await new AxeBuilder({ page }).withTags(WCAG).analyze();
  expect(results.violations).toEqual([]);
}

async function signIn(page: Page, email: string, password: string) {
  await page.goto('/login?next=/');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).toHaveURL('/');
}

async function sessionRoles(page: Page): Promise<string[]> {
  const response = await page.request.get('/api/proxy/v1/me/session');
  expect(response.status()).toBe(200);
  return (await response.json()).roles;
}

test.describe('signed out', () => {
  test('/dashboard redirects to /login with next and is never indexed', async ({
    page,
    request,
  }) => {
    const response = await request.get('/dashboard', { maxRedirects: 0 });
    expect(response.status()).toBe(307);
    expect(response.headers()['location']).toBe('/login?next=%2Fdashboard');
    expect(response.headers()['x-robots-tag']).toBe(NOINDEX);

    await page.goto('/dashboard?view=1');
    await expect(page).toHaveURL('/login?next=%2Fdashboard%3Fview%3D1');
  });
});

test.describe('signed-in member', () => {
  test.skip(
    !MEMBER_EMAIL || !MEMBER_PASSWORD,
    'Set E2E_MEMBER_EMAIL and E2E_MEMBER_PASSWORD to a MEMBER-only dev account.',
  );

  test('gets the 403 page at /dashboard, without a redirect', async ({
    page,
  }) => {
    await signIn(page, MEMBER_EMAIL!, MEMBER_PASSWORD!);
    const roles = await sessionRoles(page);
    test.skip(
      roles.some((role) => ADMIN_ROLES.includes(role)),
      'The E2E_MEMBER account holds an admin role; point it at a MEMBER-only account.',
    );

    const response = await page.goto('/dashboard');
    expect(response?.status()).toBe(403);
    expect(response?.headers()['x-robots-tag']).toBe(NOINDEX);
    await expect(page).toHaveURL('/dashboard');
    await expect(
      page.getByRole('heading', {
        level: 1,
        name: 'You don’t have access to this page',
      }),
    ).toBeVisible();
    await expect(
      page.getByRole('navigation', { name: 'Dashboard' }),
    ).toHaveCount(0);
    // The page and `forbidden()` each write the tag: every one of them has to say noindex.
    const robots = await page
      .locator('meta[name="robots"]')
      .evaluateAll((tags) => tags.map((tag) => tag.getAttribute('content')));
    expect(robots.length).toBeGreaterThan(0);
    for (const content of robots) expect(content).toContain('noindex');
    await expectNoAxeViolations(page);
  });
});

test.describe('signed-in admin', () => {
  test.skip(
    !ADMIN_EMAIL || !ADMIN_PASSWORD,
    'Set E2E_ADMIN_EMAIL and E2E_ADMIN_PASSWORD to a dev admin account.',
  );

  test('signing in with next=/dashboard lands on the Overview', async ({
    page,
  }) => {
    await page.goto('/dashboard');
    await expect(page).toHaveURL('/login?next=%2Fdashboard');
    await page.getByLabel('Email').fill(ADMIN_EMAIL!);
    await page.getByLabel('Password').fill(ADMIN_PASSWORD!);
    await page.getByRole('button', { name: 'Sign in' }).click();

    // One response signs in, checks the member and renders the dashboard: three round trips to
    // Supabase and the remote test database, which alone can take about 5s.
    await expect(page).toHaveURL('/dashboard', { timeout: 15_000 });
    await expect(
      page.getByRole('heading', { level: 1, name: 'Overview' }),
    ).toBeVisible();
  });

  test('the Overview shows the sidebar and its widgets, and is never indexed', async ({
    page,
  }) => {
    await signIn(page, ADMIN_EMAIL!, ADMIN_PASSWORD!);
    expect(
      (await sessionRoles(page)).some((r) => ADMIN_ROLES.includes(r)),
    ).toBe(true);

    const response = await page.goto('/dashboard');
    expect(response?.status()).toBe(200);
    expect(response?.headers()['x-robots-tag']).toBe(NOINDEX);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
      'content',
      'noindex, nofollow',
    );

    const main = page.getByRole('main');
    await expect(
      main.getByRole('heading', { level: 1, name: 'Overview' }),
    ).toBeVisible();
    await expect(
      main.getByRole('heading', { level: 2, name: 'Recent activity' }),
    ).toBeVisible();

    const sidebar = page.getByRole('navigation', { name: 'Dashboard' });
    // Admin accounts joins for admin.manage (Phase 06); Overview is always first.
    await expect(sidebar.getByRole('link').first()).toHaveText('Overview');
    await expect(
      sidebar.getByRole('link', { name: 'Overview' }),
    ).toHaveAttribute('aria-current', 'page');
    await expect(
      page.getByRole('button', { name: 'Dashboard menu' }),
    ).toBeHidden();

    await expectNoAxeViolations(page);
  });

  test('on a phone the drawer opens from the keyboard, traps focus and closes on Escape', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await signIn(page, ADMIN_EMAIL!, ADMIN_PASSWORD!);
    await page.goto('/dashboard');

    // The desktop sidebar is not rendered for a phone; the drawer replaces it.
    await expect(
      page.getByRole('navigation', { name: 'Dashboard' }),
    ).toHaveCount(0);

    const menu = page.getByRole('button', { name: 'Dashboard menu' });
    await menu.focus();
    await page.keyboard.press('Enter');

    const drawer = page.getByRole('dialog', { name: 'Dashboard' });
    await expect(drawer).toBeVisible();
    await expect(
      drawer
        .getByRole('navigation', { name: 'Dashboard' })
        .getByRole('link', { name: 'Overview' }),
    ).toBeVisible();

    const focusIsInDrawer = () =>
      drawer.evaluate((element) => element.contains(document.activeElement));
    await expect.poll(focusIsInDrawer).toBe(true);
    for (const key of ['Tab', 'Tab', 'Tab', 'Tab', 'Shift+Tab', 'Shift+Tab']) {
      await page.keyboard.press(key);
      await expect.poll(focusIsInDrawer, { message: key }).toBe(true);
    }

    await expectNoAxeViolations(page);

    await page.keyboard.press('Escape');
    await expect(drawer).toBeHidden();
    await expect(menu).toBeFocused();
  });

  test('choosing a link in the drawer closes it', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await signIn(page, ADMIN_EMAIL!, ADMIN_PASSWORD!);
    await page.goto('/dashboard');

    await page.getByRole('button', { name: 'Dashboard menu' }).click();
    const drawer = page.getByRole('dialog', { name: 'Dashboard' });
    await drawer.getByRole('link', { name: 'Overview' }).click();

    await expect(drawer).toBeHidden();
    await expect(page).toHaveURL('/dashboard');
  });

  test('under prefers-reduced-motion the drawer appears without sliding', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width: 375, height: 812 });
    await signIn(page, ADMIN_EMAIL!, ADMIN_PASSWORD!);
    await page.goto('/dashboard');

    await page.getByRole('button', { name: 'Dashboard menu' }).click();
    const drawer = page.getByRole('dialog', { name: 'Dashboard' });
    await expect(drawer).toBeVisible();

    // base.css collapses every transition to 0.01ms (design.md §8).
    const durationMs = await drawer.evaluate(
      (element) =>
        parseFloat(getComputedStyle(element).transitionDuration) * 1000,
    );
    expect(durationMs).toBeLessThan(1);
  });
});
