import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';

// Phase 09 (plan.md; ADR 0010 §6). Needs the backend on API_BASE_URL with the Phase 08 migration
// and seed, and the Supabase dev project from .env.local. Dev/test credentials only:
// - E2E_ADMIN_EMAIL / E2E_ADMIN_PASSWORD: a Super Admin (skipped if it lacks settings.manage);
// - E2E_MEMBER_EMAIL / E2E_MEMBER_PASSWORD: an account without settings.manage.
const ADMIN_EMAIL = process.env.E2E_ADMIN_EMAIL;
const ADMIN_PASSWORD = process.env.E2E_ADMIN_PASSWORD;
const MEMBER_EMAIL = process.env.E2E_MEMBER_EMAIL;
const MEMBER_PASSWORD = process.env.E2E_MEMBER_PASSWORD;

const SETTINGS_MANAGE = 'settings.manage';
const WCAG = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'];

async function expectNoAxeViolations(page: Page) {
  const results = await new AxeBuilder({ page }).withTags(WCAG).analyze();
  expect(results.violations).toEqual([]);
}

async function signIn(page: Page, email: string, password: string) {
  await page.goto('/login?next=/');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Sign in' }).click();
  // Sign-in round-trips to Supabase and the backend's remote database (4–5 s measured from here).
  await expect(page).toHaveURL('/', { timeout: 15_000 });
}

async function permissions(page: Page): Promise<string[]> {
  const response = await page.request.get('/api/proxy/v1/me/session');
  expect(response.status()).toBe(200);
  return (await response.json()).permissions;
}

test.describe('public header and footer', () => {
  test('the header is built from navigation, with Home current on /', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/');
    const nav = page.getByRole('navigation', { name: 'Main' });
    await expect(nav.getByRole('link', { name: 'Home' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    await expect(page.getByRole('contentinfo')).toBeVisible();
    await expectNoAxeViolations(page);
  });

  test('every header and footer link points at a page that exists', async ({
    page,
    request,
  }) => {
    await page.goto('/');
    const hrefs = await page
      .locator('header a[href^="/"], footer a[href^="/"]')
      .evaluateAll((links) =>
        links.map((link) => link.getAttribute('href') ?? ''),
      );
    for (const href of new Set(hrefs)) {
      const response = await request.get(href);
      expect(response.status(), href).toBeLessThan(400);
    }
  });

  test('on a phone the menu opens full screen and closes with Escape', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/');
    const trigger = page.getByRole('button', { name: 'Open menu' });
    await trigger.click();
    const dialog = page.getByRole('dialog', { name: 'Menu' });
    await expect(dialog.getByRole('link', { name: 'Home' })).toBeVisible();
    await expectNoAxeViolations(page);
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
    await expect(trigger).toBeFocused();
  });
});

test.describe('settings pages: access', () => {
  test('signed out, they redirect to /login', async ({ page }) => {
    await page.goto('/dashboard/settings/navigation');
    await expect(page).toHaveURL(/\/login\?next=/);
  });

  test('an account without settings.manage gets 403', async ({ page }) => {
    test.skip(
      !MEMBER_EMAIL || !MEMBER_PASSWORD,
      'Set E2E_MEMBER_EMAIL and E2E_MEMBER_PASSWORD.',
    );
    await signIn(page, MEMBER_EMAIL!, MEMBER_PASSWORD!);
    test.skip(
      (await permissions(page)).includes(SETTINGS_MANAGE),
      'The E2E_MEMBER account holds settings.manage; point it at another account.',
    );
    for (const path of [
      '/dashboard/settings/general',
      '/dashboard/settings/navigation',
    ]) {
      const response = await page.goto(path);
      expect(response?.status()).toBe(403);
    }
    const api = await page.request.get('/api/proxy/v1/admin/settings');
    expect(api.status()).toBe(403);
  });
});

test.describe('Super Admin', () => {
  test.skip(
    !ADMIN_EMAIL || !ADMIN_PASSWORD,
    'Set E2E_ADMIN_EMAIL and E2E_ADMIN_PASSWORD to a Super Admin dev account.',
  );

  test('edits a footer link and it shows on / without a deploy (FOOT-01)', async ({
    page,
  }) => {
    await signIn(page, ADMIN_EMAIL!, ADMIN_PASSWORD!);
    test.skip(
      !(await permissions(page)).includes(SETTINGS_MANAGE),
      'The E2E_ADMIN account lacks settings.manage; use a Super Admin.',
    );
    const label = `E2E link ${Date.now()}`;
    const renamed = `${label} renamed`;

    await page.goto('/dashboard/settings/navigation');
    await page.getByRole('tab', { name: 'Footer' }).click();
    await expectNoAxeViolations(page);
    await page.getByRole('button', { name: 'Add link' }).click();
    const add = page.getByRole('dialog', { name: 'Add a link' });
    await add.getByLabel('Text').fill(label);
    await add.getByLabel('Address').fill('/');
    await add.getByRole('button', { name: 'Add link' }).click();
    await expect(add).toHaveCount(0);

    try {
      await page.getByRole('button', { name: `Edit “${label}”` }).click();
      const edit = page.getByRole('dialog', { name: `Edit “${label}”` });
      await edit.getByLabel('Text').fill(renamed);
      await edit.getByRole('button', { name: 'Save link' }).click();
      await expect(edit).toHaveCount(0);

      await page.goto('/');
      const footer = page.getByRole('navigation', { name: 'Footer' });
      await expect(footer.getByRole('link', { name: renamed })).toHaveAttribute(
        'href',
        '/',
      );
    } finally {
      // Leave the dev menu as it was.
      await page.goto('/dashboard/settings/navigation');
      await page.getByRole('tab', { name: 'Footer' }).click();
      const remove = page.getByRole('button', { name: /^Delete “E2E link/ });
      // Wait for the menu itself (a list or its empty state), not its loading skeleton.
      await expect(
        page
          .getByText('This menu has no links yet.')
          .or(page.getByRole('button', { name: /^Delete “/ }).first()),
      ).toBeVisible();
      while ((await remove.count()) > 0) {
        await remove.first().click();
        await page.getByRole('button', { name: 'Delete link' }).click();
        await expect(page.getByRole('alertdialog')).toHaveCount(0);
      }
      await expect(remove).toHaveCount(0);
    }
  });

  test('the settings form loads and passes axe', async ({ page }) => {
    await signIn(page, ADMIN_EMAIL!, ADMIN_PASSWORD!);
    test.skip(
      !(await permissions(page)).includes(SETTINGS_MANAGE),
      'The E2E_ADMIN account lacks settings.manage; use a Super Admin.',
    );
    await page.goto('/dashboard/settings/general');
    await expect(page.getByLabel('Chapter name')).not.toHaveValue('');
    await expectNoAxeViolations(page);
  });
});
