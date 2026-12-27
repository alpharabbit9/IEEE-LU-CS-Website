import { expect, type Page, test } from '@playwright/test';
import { ADMIN, expectSound, signIn } from './helpers';

/** Phase 38 (plan.md): GAL-01 to GAL-06, against the demo albums and one made here. */
const ALBUM = 'Modern Web Workshop';

async function openAlbum(page: Page): Promise<void> {
  await page.goto('/gallery');
  await page.getByRole('link', { name: new RegExp(ALBUM) }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(ALBUM);
}

test('albums by year, and the viewer with the keyboard', async ({ page }) => {
  await page.goto('/gallery');
  await expect(page.getByRole('heading', { level: 2 }).first()).toHaveText(
    /^\d{4}$/,
  );
  await expectSound(page);
  await openAlbum(page);
  await expectSound(page);

  const tiles = page.getByRole('main').getByRole('listitem').getByRole('link');
  await tiles.first().focus();
  await page.keyboard.press('Enter');
  const viewer = page.getByRole('dialog', { name: ALBUM });
  await expect(viewer.getByText('1 of 8')).toBeVisible();
  await expectSound(page);
  await page.keyboard.press('ArrowRight');
  await expect(viewer.getByText('2 of 8')).toBeVisible();
  for (let presses = 0; presses < 8; presses += 1) {
    await page.keyboard.press('Tab');
    expect(
      await viewer.evaluate((node) => node.contains(document.activeElement)),
    ).toBe(true);
  }
  await page.keyboard.press('Escape');
  await expect(viewer).toBeHidden();
  await expect(tiles.nth(1)).toBeFocused();
});

test('the event and its album lead to each other', async ({ page }) => {
  await openAlbum(page);
  await page.getByRole('link', { name: 'About the event' }).click();
  await page.getByRole('link', { name: /View gallery/ }).click();
  await expect(page).toHaveURL(/\/events\/[\w-]+\/gallery$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(ALBUM);
  expect((await page.goto('/gallery/no-such-album'))!.status()).toBe(404);
});

test.describe('on a phone', () => {
  test.use({ hasTouch: true, viewport: { width: 375, height: 812 } });

  test('a swipe shows the next photo', async ({ page }) => {
    await openAlbum(page);
    await expectSound(page);
    await page
      .getByRole('main')
      .getByRole('listitem')
      .getByRole('link')
      .first()
      .tap();
    const viewer = page.getByRole('dialog', { name: ALBUM });
    await expect(viewer.getByText('1 of 8')).toBeVisible();
    const touch = await page.context().newCDPSession(page);
    const at = (x: number) => ({ touchPoints: [{ x, y: 400 }] });
    await touch.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      ...at(300),
    });
    await touch.send('Input.dispatchTouchEvent', {
      type: 'touchMove',
      ...at(180),
    });
    await touch.send('Input.dispatchTouchEvent', {
      type: 'touchMove',
      ...at(90),
    });
    await touch.send('Input.dispatchTouchEvent', {
      type: 'touchEnd',
      touchPoints: [],
    });
    await expect(viewer.getByText('2 of 8')).toBeVisible();
  });
});

test('ten photos at once, one of them on the second try', async ({ page }) => {
  test.skip(!ADMIN[0], 'Needs the test accounts.');
  test.setTimeout(120_000);
  const title = `Upload Test ${Date.now()}`;
  await signIn(page, '/dashboard/gallery');
  await expectSound(page);
  await page.getByRole('button', { name: 'Add an album' }).click();
  await page.getByLabel('Title', { exact: true }).last().fill(title);
  await page.getByRole('button', { name: 'Add album' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(title);

  // Each photo is a little wider than the one before, so the order shows in the result.
  const files = await page.evaluate(async () => {
    const all: string[] = [];
    for (let index = 0; index < 10; index += 1) {
      const canvas = document.createElement('canvas');
      canvas.width = 100 + index;
      canvas.height = 80;
      canvas.getContext('2d')!.fillRect(0, 0, 50, 50);
      all.push(canvas.toDataURL('image/png').split(',')[1]);
    }
    return all;
  });
  let broken = false;
  await page.route('**/upload/sign/**', async (route) => {
    if (route.request().method() !== 'PUT' || broken) return route.continue();
    broken = true;
    return route.abort();
  });
  await page.getByLabel('Photos to add').setInputFiles(
    files.map((data, index) => ({
      name: `photo-${index}.png`,
      mimeType: 'image/png',
      buffer: Buffer.from(data, 'base64'),
    })),
  );
  await expect(page.getByText('9 of 10 added.')).toBeVisible({
    timeout: 60_000,
  });
  await page.getByRole('button', { name: /^Try photo-\d\.png again$/ }).click();
  await expect(page.getByText('10 of 10 added.')).toBeVisible();
  const items = page.getByRole('list', { name: 'Photos and videos' });
  await expect(items.getByRole('listitem')).toHaveCount(10);
  await expectSound(page);

  await page.getByRole('button', { name: 'Edit photo 1', exact: true }).click();
  await page.getByLabel('Description', { exact: true }).fill('A black square');
  await page.getByLabel('Caption').fill('The first one');
  await page.getByRole('button', { name: 'Save details' }).click();
  await expect(items.getByText('The first one')).toBeVisible();
  await page.getByRole('link', { name: 'See it on the website' }).click();
  await expect(page).toHaveURL(/\/gallery\/upload-test-/);
  const photos = page.getByRole('main').getByRole('listitem').getByRole('img');
  await expect(photos).toHaveCount(10);
  expect(
    await photos.evaluateAll((all) =>
      all.map((one) => Number(one.getAttribute('width'))),
    ),
  ).toEqual(Array.from({ length: 10 }, (_, index) => 100 + index));
  await expect(photos.first()).toHaveAttribute('alt', 'A black square');

  await page.goBack();
  await page.getByRole('button', { name: 'Remove album' }).click();
  await page
    .getByRole('alertdialog')
    .getByRole('button', { name: 'Remove album' })
    .click();
  await expect(page).toHaveURL('/dashboard/gallery');
});
