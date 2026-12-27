import AxeBuilder from '@axe-core/playwright';
import { type BrowserContext, expect, type Page, test } from '@playwright/test';

// Phase 04 (plan.md; ADR 0006). Needs the backend on API_BASE_URL and the Supabase dev project from
// .env.local. The signed-in journey also needs a real member account: set E2E_MEMBER_EMAIL and
// E2E_MEMBER_PASSWORD (dev/test credentials only) or it is skipped.
const MEMBER_EMAIL = process.env.E2E_MEMBER_EMAIL;
const MEMBER_PASSWORD = process.env.E2E_MEMBER_PASSWORD;

const WCAG = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'];

async function expectNoAxeViolations(page: Page) {
  const results = await new AxeBuilder({ page }).withTags(WCAG).analyze();
  expect(results.violations).toEqual([]);
}

/** Every Supabase cookie must be invisible to page JavaScript (NFR-05). */
async function expectAuthCookiesLocked(context: BrowserContext) {
  const authCookies = (await context.cookies()).filter((cookie) =>
    cookie.name.startsWith('sb-'),
  );
  expect(authCookies.length).toBeGreaterThan(0);
  for (const cookie of authCookies) {
    expect(cookie, cookie.name).toMatchObject({
      httpOnly: true,
      sameSite: 'Lax',
      path: '/',
    });
  }
}

test.describe('signed out', () => {
  test('protected pages redirect to /login with a safe next path', async ({
    page,
  }) => {
    await page.goto('/dashboard/events?page=2');
    await expect(page).toHaveURL(
      '/login?next=%2Fdashboard%2Fevents%3Fpage%3D2',
    );

    await page.goto('/me');
    await expect(page).toHaveURL('/login?next=%2Fme');
  });

  test('the header offers Login', async ({ page }) => {
    await page.goto('/');
    const header = page.getByRole('banner');
    await expect(header.getByRole('link', { name: 'Login' })).toHaveAttribute(
      'href',
      '/login',
    );
    await expect(header.getByRole('button', { name: 'Profile' })).toHaveCount(
      0,
    );
  });

  test('wrong credentials show a plain-language error', async ({ page }) => {
    await page.goto('/login');
    await page.getByLabel('Email').fill('e2e-nobody@example.com');
    await page.getByLabel('Password').fill('not-the-password');
    await page.getByRole('button', { name: 'Sign in' }).click();

    await expect(page.getByRole('main').getByRole('alert')).toHaveText(
      'Email or password is incorrect.',
    );
    await expect(page).toHaveURL('/login');
  });

  test('an open redirect through next is impossible', async ({ page }) => {
    await page.goto('/login?next=//evil.example/steal');
    // The page normalises next before it reaches the form; the register link shows the result.
    await expect(
      page.getByRole('link', { name: 'Create your account' }),
    ).toHaveAttribute('href', '/register');
  });

  test('sign-up with an IEEE ID that is not on the roster says "Invalid IEEE ID"', async ({
    page,
  }) => {
    await page.goto('/register');
    await page.getByLabel('Full name').fill('Nobody On The Roster');
    await page.getByLabel('IEEE ID').fill('e2e-not-on-roster');
    await page.getByLabel('Email').fill('e2e-nobody@example.com');
    await page.getByLabel('Student ID').fill('e2e-0000');
    await page.getByLabel('Department').fill('CSE');
    await page.getByLabel('Batch').fill('62');
    await page.getByLabel('Section').fill('B');
    await page.getByLabel('Password', { exact: true }).fill('a long password');
    await page.getByLabel('Confirm password').fill('a long password');
    await page.getByRole('button', { name: 'Create account' }).click();

    await expect(page.getByRole('main').getByRole('alert')).toContainText(
      'Invalid IEEE ID.',
    );
    await expect(page.getByLabel('IEEE ID')).toHaveAttribute(
      'aria-invalid',
      'true',
    );
  });

  test('a reset request answers the same for any address and stores its PKCE cookie HttpOnly', async ({
    page,
    context,
  }) => {
    await page.goto('/forgot-password');
    await page.getByLabel('Email').fill('e2e-nobody@example.com');
    await page.getByRole('button', { name: 'Send reset link' }).click();

    await expect(page.getByRole('status')).toContainText(
      'If an account exists for e2e-nobody@example.com',
    );
    await expectAuthCookiesLocked(context);
  });

  test('an expired or forged email link ends on the reset page with an explanation', async ({
    page,
  }) => {
    await page.goto('/auth/callback?code=forged&next=/set-password');
    await expect(page).toHaveURL('/forgot-password?link=expired');
    await expect(page.getByRole('main').getByRole('alert')).toContainText(
      'expired',
    );
  });

  test('set-password without a session explains the link expired', async ({
    page,
  }) => {
    await page.goto('/set-password');
    await expect(
      page.getByRole('heading', { name: 'This link has expired' }),
    ).toBeVisible();
  });
});

test.describe('the API proxy', () => {
  test('forwards to the backend, which answers 401 without a session', async ({
    request,
  }) => {
    const response = await request.get('/api/proxy/v1/me/session');
    expect(response.status()).toBe(401);
    expect((await response.json()).code).toBe('UNAUTHENTICATED');
    expect(response.headers()['set-cookie']).toBeUndefined();
  });

  test('answers 404 outside the allow-listed /v1 prefix', async ({
    request,
  }) => {
    for (const path of ['/api/proxy/docs', '/api/proxy/v2/me/session']) {
      expect((await request.get(path)).status(), path).toBe(404);
    }
  });

  test('blocks cross-site and origin-less state-changing requests', async ({
    request,
  }) => {
    const crossSite = await request.post('/api/proxy/v1/accounts', {
      headers: { 'sec-fetch-site': 'cross-site' },
      data: {},
    });
    expect(crossSite.status()).toBe(403);

    const foreignOrigin = await request.post('/api/proxy/v1/accounts', {
      headers: { origin: 'https://evil.example' },
      data: {},
    });
    expect(foreignOrigin.status()).toBe(403);
  });
});

test.describe('accessibility', () => {
  for (const path of [
    '/login',
    '/register',
    '/forgot-password',
    '/set-password',
  ]) {
    test(`${path} has no WCAG 2.1 AA violations`, async ({ page }) => {
      await page.goto(path);
      await expectNoAxeViolations(page);
    });
  }

  test('/login with validation errors has no WCAG 2.1 AA violations', async ({
    page,
  }) => {
    await page.goto('/login');
    await page.getByRole('button', { name: 'Sign in' }).click();
    await expect(page.getByLabel('Email')).toHaveAttribute(
      'aria-invalid',
      'true',
    );
    await expectNoAxeViolations(page);
  });
});

test.describe('layout', () => {
  for (const [width, expected] of [
    [375, 343], // full width inside the 16px gutters
    [1280, 512], // capped at 32rem
  ] as const) {
    test(`the auth card is ${expected}px wide on a ${width}px screen`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto('/login');
      const box = await page
        .getByRole('region', { name: 'Sign in' })
        .boundingBox();
      expect(Math.round(box?.width ?? 0)).toBe(expected);
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth,
        ),
      ).toBe(true);
    });
  }
});

test.describe('signed in', () => {
  test.skip(
    !MEMBER_EMAIL || !MEMBER_PASSWORD,
    'Set E2E_MEMBER_EMAIL and E2E_MEMBER_PASSWORD to a dev member account.',
  );

  test('sign in, reach the API through the proxy, then log out', async ({
    page,
    context,
  }) => {
    await page.goto('/login?next=/');
    await page.getByLabel('Email').fill(MEMBER_EMAIL!);
    await page.getByLabel('Password').fill(MEMBER_PASSWORD!);
    await page.getByRole('button', { name: 'Sign in' }).click();
    await expect(page).toHaveURL('/');

    await expectAuthCookiesLocked(context);
    expect(await page.evaluate(() => document.cookie)).not.toContain('sb-');

    const session = await page.request.get('/api/proxy/v1/me/session');
    expect(session.status()).toBe(200);
    expect((await session.json()).roles).toContain('MEMBER');

    const profile = page
      .getByRole('banner')
      .getByRole('button', { name: 'Profile' });
    await profile.focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('menuitem').first()).toBeFocused();
    await page.keyboard.press('End');
    await expect(page.getByRole('menuitem', { name: 'Log out' })).toBeFocused();
    await expectNoAxeViolations(page);
    await page.keyboard.press('Enter');

    await expect(
      page.getByRole('banner').getByRole('link', { name: 'Login' }),
    ).toBeVisible();
    expect(
      (await context.cookies()).filter(
        (cookie) =>
          cookie.name.startsWith('sb-') && cookie.name.endsWith('auth-token'),
      ),
    ).toEqual([]);
  });
});
