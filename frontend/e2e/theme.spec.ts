import { expect, test } from '@playwright/test';
import { expectSound } from './helpers';

// plan.md Phase 43, ADR 0040.
const background = 'getComputedStyle(document.documentElement).backgroundColor';

test.describe('without scripts', () => {
  test.use({ javaScriptEnabled: false });
  test('the first paint already follows the system or the choice', async ({
    browser,
    baseURL,
  }) => {
    const read = async (colorScheme: 'light' | 'dark', theme?: string) => {
      const context = await browser.newContext({ colorScheme, baseURL });
      if (theme) {
        await context.addCookies([
          { name: 'theme', value: theme, url: baseURL! },
        ]);
      }
      const page = await context.newPage();
      await page.goto('/contact');
      const color = await page.evaluate<string>(background);
      await context.close();
      return color;
    };
    const [light, dark] = [await read('light'), await read('dark')];
    expect(light).not.toBe(dark);
    expect(await read('light', 'dark')).toBe(dark);
    expect(await read('dark', 'light')).toBe(light);
  });
});

test('the switch is remembered on the next pages', async ({ page }) => {
  await page.goto('/about');
  const before = await page.evaluate<string>(background);
  await page.getByRole('button', { name: 'Switch to dark theme' }).click();
  const dark = await page.evaluate<string>(background);
  expect(dark).not.toBe(before);
  await page.getByRole('contentinfo').getByRole('link').first().click();
  await page.goto('/events');
  expect(await page.evaluate<string>(background)).toBe(dark);
  await expect(
    page.getByRole('button', { name: 'Switch to light theme' }),
  ).toBeVisible();
});

test('phones find the switch in the menu', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Open menu' }).click();
  await page.getByRole('button', { name: 'Switch to dark theme' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expectSound(page);
});

test('a certificate check stays light', async ({ page }) => {
  const color = async (colorScheme: 'light' | 'dark') => {
    await page.emulateMedia({ colorScheme });
    await page.goto('/verify/UNKNOWN-CODE');
    return page
      .getByRole('article')
      .evaluate((one) => getComputedStyle(one).backgroundColor);
  };
  const light = await color('light');
  expect(await color('dark')).toBe(light);
  await expectSound(page);
});
