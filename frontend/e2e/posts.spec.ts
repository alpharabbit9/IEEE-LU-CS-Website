import { expect, test } from '@playwright/test';
import { ADMIN, approve, expectSound, signIn, takeOff } from './helpers';

// Phases 33 and 34 (plan.md; ADR 0032). Needs the backend on API_BASE_URL with the seed applied and
// E2E_ADMIN_* (Super Admin), who here is author and reviewer in turn. Every run takes its post off
// the website again.
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
);

test.use({ contextOptions: { reducedMotion: 'reduce' } });

for (const width of [375, 1280]) {
  test(`posts at ${width}px are sound and can be filtered`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/posts');
    await expect(
      page.getByRole('heading', { level: 1, name: 'Posts' }),
    ).toBeVisible();
    await expectSound(page);
    await page.goto('/posts?tag=no-such-tag');
    await expect(page.getByText('No posts match these filters.')).toBeVisible();
  });
}

test('an unknown post is a real 404', async ({ page }) => {
  expect((await page.goto('/posts/no-such-post'))?.status()).toBe(404);
});

test('from an empty page to the website', async ({ page, browser }) => {
  test.skip(!ADMIN[0] || !ADMIN[1], 'E2E_ADMIN_* not set');
  test.setTimeout(150_000);
  const title = `Test post ${Date.now()}`;
  await signIn(page, '/me/submissions');
  await page.getByRole('link', { name: /^Write a post/ }).click();

  const text = page.getByRole('textbox', { name: 'Text' });
  await page.getByLabel('Title').fill(title);
  await page.getByLabel('Type').selectOption({ label: 'Technical article' });
  await text.click();
  await page.keyboard.type('Robots need patience.');
  await page.keyboard.press('Enter');
  await page.getByRole('button', { name: 'Code block' }).click();
  await page.keyboard.type('<script>alert("x")</script>');
  await page.getByRole('button', { name: 'Picture', exact: true }).click();
  await page
    .getByLabel('Picture', { exact: true })
    .and(page.locator('input'))
    .setInputFiles({ name: 'robot.png', mimeType: 'image/png', buffer: PNG });
  await page.getByLabel('What it shows').fill('A very small robot');
  await page.getByRole('button', { name: 'Add picture' }).click();
  await expect(
    text.getByRole('img', { name: 'A very small robot' }),
  ).toBeVisible();
  await page.getByRole('textbox', { name: 'Tags (optional)' }).fill('Robots');
  await page.keyboard.press('Enter');
  await page
    .getByLabel('Cover picture')
    .setInputFiles({ name: 'cover.png', mimeType: 'image/png', buffer: PNG });
  await expectSound(page);

  // A draft survives a reload, at its own address.
  await page.getByRole('button', { name: 'Save draft' }).click();
  await expect(page.getByText(/^Saved at/)).toBeVisible();
  await expect(page).toHaveURL(/\/me\/submissions\/posts\/[0-9a-f-]{36}$/);
  await page.reload();
  await expect(page.getByLabel('Title')).toHaveValue(title);
  await expect(text).toContainText('Robots need patience.');
  await expect(page.getByAltText('Cover picture preview')).toBeVisible();
  await page.getByRole('button', { name: 'Submit for review' }).click();
  await expect(page).toHaveURL('/me/submissions');
  const mine = page.getByRole('article').filter({ hasText: title });
  await expect(mine.getByText('Waiting for review')).toBeVisible();
  await expectSound(page);

  await approve(page, title);
  await expect(
    page
      .getByRole('dialog', { name: title })
      .getByText('Robots need patience.'),
  ).toBeVisible();
  await expectSound(page);

  try {
    // A visitor, with no session at all.
    const visitor = await (await browser.newContext()).newPage();
    let ran = false;
    visitor.on('dialog', () => (ran = true));
    await visitor.goto('/posts?tag=robots');
    await visitor.getByRole('link', { name: title }).click();
    await expect(
      visitor.getByRole('heading', { level: 1, name: title }),
    ).toBeVisible();
    await expect(
      visitor.getByText('<script>alert("x")</script>'),
    ).toBeVisible();
    expect(ran).toBe(false);
    const picture = visitor.getByRole('img', { name: 'A very small robot' });
    await picture.scrollIntoViewIfNeeded();
    await expect
      .poll(() =>
        picture.evaluate((img) => (img as HTMLImageElement).naturalWidth),
      )
      .toBeGreaterThan(0);
    await expectSound(visitor);
    await visitor.getByRole('link', { name: 'See their profile' }).click();
    await expect(visitor.getByRole('link', { name: title })).toBeVisible();
    await visitor.goto('/');
    await expect(
      visitor.getByRole('heading', { name: 'From our members' }),
    ).toBeVisible();
  } finally {
    await takeOff(page);
  }
});
