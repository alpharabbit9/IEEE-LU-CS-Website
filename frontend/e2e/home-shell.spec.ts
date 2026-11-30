import { expect, test } from '@playwright/test';
import { captureMatrix } from './helpers/capture';

test('the empty shell at / renders without console errors', async ({
  page,
}) => {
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
