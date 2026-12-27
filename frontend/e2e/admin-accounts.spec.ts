import AxeBuilder from '@axe-core/playwright';
import {
  type APIRequestContext,
  type Browser,
  expect,
  type Page,
  test,
} from '@playwright/test';

// Phase 06 (plan.md; ADR 0008): the PRD Phase 0 gate through the real stack. Needs the backend on
// API_BASE_URL and the Supabase dev project. Dev/test credentials only (frontend/.env.example):
// - E2E_ADMIN_*: a Super Admin;
// - E2E_MEMBER_*: a MEMBER-only account, which the Super Admin promotes to a Media Department Admin
//   (GALLERY) and demotes again. Skipped when it holds an admin role before the test starts.
// No test here sends an invitation email: Supabase's built-in mailer is limited (ADR 0008 §7).
const ADMIN_EMAIL = process.env.E2E_ADMIN_EMAIL;
const ADMIN_PASSWORD = process.env.E2E_ADMIN_PASSWORD;
const MEMBER_EMAIL = process.env.E2E_MEMBER_EMAIL;
const MEMBER_PASSWORD = process.env.E2E_MEMBER_PASSWORD;

const ADMIN_ROLES = ['DEPARTMENT_ADMIN', 'EXECUTIVE_ADMIN', 'SUPER_ADMIN'];
const WCAG = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'];
const PAGE = '/dashboard/settings/admins';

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

async function signedInPage(browser: Browser, email: string, password: string) {
  const context = await browser.newContext();
  const page = await context.newPage();
  await signIn(page, email, password);
  return page;
}

interface Session {
  member: { id: string; fullName: string };
  roles: string[];
}

async function session(request: APIRequestContext): Promise<Session> {
  const response = await request.get('/api/proxy/v1/me/session');
  expect(response.status()).toBe(200);
  return response.json();
}

test.describe('signed out', () => {
  test(`${PAGE} sends visitors to sign in`, async ({ page }) => {
    await page.goto(PAGE);
    await expect(page).toHaveURL(`/login?next=${encodeURIComponent(PAGE)}`);
  });

  test('the admin-accounts API refuses anonymous calls', async ({
    request,
  }) => {
    const response = await request.get('/api/proxy/v1/admin/accounts');
    expect(response.status()).toBe(401);
  });
});

test.describe('Super Admin', () => {
  test.skip(
    !ADMIN_EMAIL || !ADMIN_PASSWORD,
    'Set E2E_ADMIN_EMAIL and E2E_ADMIN_PASSWORD to a dev Super Admin account.',
  );

  test('finds Admin accounts in the sidebar and sees every account with its role', async ({
    page,
  }) => {
    await signIn(page, ADMIN_EMAIL!, ADMIN_PASSWORD!);
    const me = await session(page.request);
    test.skip(
      !me.roles.includes('SUPER_ADMIN'),
      'E2E_ADMIN is not a Super Admin.',
    );

    await page.goto('/dashboard');
    await page
      .getByRole('navigation', { name: 'Dashboard' })
      .getByRole('link', { name: 'Admin accounts' })
      .click();
    await expect(page).toHaveURL(PAGE);
    await expect(
      page.getByRole('heading', { level: 1, name: 'Admin accounts' }),
    ).toBeVisible();

    const ownRow = page
      .getByRole('row')
      .filter({ hasText: `${me.member.fullName} (you)` });
    await expect(ownRow).toContainText('Super Admin');
    await expect(
      page.getByText(/^Showing \d+–\d+ of \d+ accounts$/),
    ).toBeVisible();

    await page.getByLabel('Show').selectOption('MEMBERS');
    await expect(ownRow).toHaveCount(0);

    await expectNoAxeViolations(page);
  });

  test('the invite form explains what is missing and closes with Escape', async ({
    page,
  }) => {
    await signIn(page, ADMIN_EMAIL!, ADMIN_PASSWORD!);
    await page.goto(PAGE);

    const trigger = page.getByRole('button', { name: 'Invite admin' });
    await trigger.click();
    const dialog = page.getByRole('dialog', { name: 'Invite an admin' });
    await dialog.getByRole('button', { name: 'Send invitation' }).click();
    await expect(
      dialog.getByText('Enter the person’s full name.'),
    ).toBeVisible();
    await expect(
      dialog.getByText('Choose at least one section for a Department Admin.'),
    ).toBeVisible();
    await expectNoAxeViolations(page);

    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();
  });

  test('cannot remove the last Super Admin', async ({ page }) => {
    await signIn(page, ADMIN_EMAIL!, ADMIN_PASSWORD!);
    const me = await session(page.request);
    const superAdmins = await page.request.get(
      '/api/proxy/v1/admin/accounts?role=SUPER_ADMIN&pageSize=2',
    );
    // With a second Super Admin this would really remove the role, so it only runs with one.
    test.skip(
      (await superAdmins.json()).total !== 1,
      'More than one Super Admin exists.',
    );

    await page.goto(PAGE);
    await page
      .getByRole('button', { name: `Manage access for ${me.member.fullName}` })
      .click();
    await page
      .getByRole('button', {
        name: `Remove the Super Admin role from ${me.member.fullName}`,
      })
      .click();
    const confirm = page.getByRole('alertdialog');
    await confirm.getByRole('button', { name: 'Remove role' }).click();

    await expect(confirm.getByRole('alert')).toContainText(
      'This is the only Super Admin.',
    );
    expect((await session(page.request)).roles).toContain('SUPER_ADMIN');
  });
});

test.describe('PRD Phase 0 gate: a restricted admin', () => {
  test.skip(
    !ADMIN_EMAIL || !ADMIN_PASSWORD || !MEMBER_EMAIL || !MEMBER_PASSWORD,
    'Set E2E_ADMIN_* (Super Admin) and E2E_MEMBER_* (MEMBER-only) dev accounts.',
  );

  test('a member is blocked, becomes a Media Department Admin, then is blocked again', async ({
    browser,
  }) => {
    const member = await signedInPage(browser, MEMBER_EMAIL!, MEMBER_PASSWORD!);
    const before = await session(member.request);
    test.skip(
      before.roles.some((role) => ADMIN_ROLES.includes(role)),
      'E2E_MEMBER holds an admin role; point it at a MEMBER-only account.',
    );
    expect((await member.goto('/dashboard'))?.status()).toBe(403);

    const admin = await signedInPage(browser, ADMIN_EMAIL!, ADMIN_PASSWORD!);
    const removeRole = () =>
      admin.request.delete(
        `/api/proxy/v1/admin/accounts/${before.member.id}/roles/DEPARTMENT_ADMIN`,
      );
    try {
      await admin.goto(PAGE);
      await admin.getByLabel('Search').fill(before.member.fullName);
      await admin
        .getByRole('button', {
          name: `Manage access for ${before.member.fullName}`,
        })
        .click();
      const dialog = admin.getByRole('dialog', {
        name: `Access for ${before.member.fullName}`,
      });
      await dialog
        .getByRole('combobox', { name: 'Role' })
        .selectOption('DEPARTMENT_ADMIN');
      await dialog.getByLabel('Gallery').check();
      await dialog.getByRole('button', { name: 'Add role' }).click();
      await expect(admin.getByText('Role added')).toBeVisible();

      // Effective on the member's next request: dashboard yes, admin accounts no.
      expect((await member.goto('/dashboard'))?.status()).toBe(200);
      const sidebar = member.getByRole('navigation', { name: 'Dashboard' });
      await expect(sidebar.getByRole('link')).toHaveText([
        'Overview',
        'Gallery',
      ]);
      // A streamed page has sent its status before the refusal, so the page itself is checked.
      await member.goto(PAGE);
      await expect(
        member.getByRole('heading', {
          name: 'You don’t have access to this page',
        }),
      ).toBeVisible();
      expect((await session(member.request)).roles).toEqual([
        'DEPARTMENT_ADMIN',
        'MEMBER',
      ]);

      await dialog
        .getByRole('button', {
          name: `Remove the Department Admin role from ${before.member.fullName}`,
        })
        .click();
      await admin
        .getByRole('alertdialog')
        .getByRole('button', { name: 'Remove role' })
        .click();
      await expect(admin.getByText('Role removed')).toBeVisible();

      expect((await member.goto('/dashboard'))?.status()).toBe(403);
    } finally {
      // Leave the account MEMBER-only even when an assertion failed midway.
      await removeRole();
      await member.context().close();
      await admin.context().close();
    }
  });
});
