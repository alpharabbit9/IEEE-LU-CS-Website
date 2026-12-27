import { expect, test } from '@playwright/test';
import { captureMatrix } from './helpers/capture';

test('Home renders without console errors', async ({ page }) => {
  const problems: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') problems.push(message.text());
  });
  page.on('pageerror', (error) => problems.push(error.message));

  const response = await page.goto('/');

  expect(response?.status()).toBe(200);
  await expect(page.getByRole('main')).toBeAttached();
  await captureMatrix(page, { name: 'home', state: 'default' });
  expect(problems).toEqual([]);
});

test('the header fits the narrowest phone, signed out and signed in', async ({
  page,
}) => {
  const [email, password] = [
    process.env.E2E_ADMIN_EMAIL,
    process.env.E2E_ADMIN_PASSWORD,
  ];
  test.skip(!email || !password, 'E2E_ADMIN_* not set');
  await page.setViewportSize({ width: 320, height: 700 });
  const fits = () =>
    page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    );
  await page.goto('/login?next=/me');
  expect(await fits(), 'signed out').toBe(true);
  await page.getByLabel('Email').fill(email!);
  await page.getByLabel('Password').fill(password!);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).toHaveURL('/me', { timeout: 30_000 });
  await expect(
    page.getByRole('button', { name: /^Notifications/ }),
  ).toBeVisible();
  await expect(
    page.getByRole('banner').getByRole('button', { name: 'Profile' }),
  ).toBeVisible();
  expect(await fits(), 'signed in').toBe(true);
});
