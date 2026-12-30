import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

// Phase 16 (plan.md; ADR 0018). Works with an empty chapter and with content: it checks what must
// hold for both. The sections' contents are covered by src/app/(public)/page.test.tsx.
const WCAG = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'];

for (const width of [375, 768, 1280]) {
  test(`/ at ${width}px: one headline, no sideways scroll, axe clean`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      'Build software with other students at Leading University',
    );
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true);
    const results = await new AxeBuilder({ page }).withTags(WCAG).analyze();
    expect(results.violations).toEqual([]);
  });
}

test('the hero makes its entrance on a load, and any key ends it', async ({
  page,
}) => {
  await page.goto('/');
  const entering = page.locator('[data-enter]');
  const button = page
    .getByRole('main')
    .getByRole('link', { name: 'Apply to join' })
    .first();
  await expect(entering).toHaveCount(0, { timeout: 8000 });
  await expect(button).toHaveCSS('opacity', '1');

  await page.reload();
  await expect(entering.locator('canvas')).toHaveCount(2);
  await expect(async () => {
    await page.keyboard.press('Shift');
    await expect(entering).toHaveCount(0, { timeout: 200 });
  }).toPass({ timeout: 2000 });

  // A link back to Home shows the hero at once.
  await page.getByRole('link', { name: 'About', exact: true }).first().click();
  await expect(page).toHaveURL('/about');
  await page.getByRole('link', { name: /home/ }).first().click();
  await expect(page).toHaveURL('/');
  await expect(button).toBeVisible();
  await expect(entering).toHaveCount(0);
});

test('the hero leads to Join', async ({ page }) => {
  await page.goto('/');
  await page
    .getByRole('main')
    .getByRole('link', { name: 'Apply to join' })
    .first()
    .click();
  await expect(page).toHaveURL('/join');
});

test('the path rests at the logo, follows the pointer and works by keyboard', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  const readout = page.getByText(/steps, found after checking/);
  await expect(page.getByRole('button', { name: 'Reset walls' })).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  await expect(readout).toHaveCount(0);
  // Again until the script listens.
  await expect(async () => {
    await page.mouse.move(1100, 750);
    await page.mouse.move(1100, 755);
    await expect(readout).toBeVisible({ timeout: 250 });
  }).toPass();
  // Over the header the pointer has left the section.
  await page.mouse.move(740, 40);
  await expect(readout).toHaveCount(0);

  await page.getByRole('application').focus();
  await page.keyboard.press('ArrowRight');
  await expect(readout).toHaveText(/^1 steps/);
});

test('the circuit closes only on the main button, whatever walls are drawn', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  const hero = page.locator('main section').first();
  const apply = hero.getByRole('link', { name: 'Apply to join' });
  await expect(page.getByRole('button', { name: 'Reset walls' })).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  await expect(hero).not.toHaveAttribute('data-connected');
  // Again until the script listens.
  await expect(async () => {
    await page.mouse.move(740, 40);
    await apply.hover();
    await expect(hero).toHaveAttribute('data-connected', /.*/, {
      timeout: 2000,
    });
  }).toPass();
  await page.mouse.move(740, 40);
  await expect(hero).not.toHaveAttribute('data-connected');
  await apply.focus();
  await expect(hero).toHaveAttribute('data-connected');
  await apply.blur();
  await expect(hero).not.toHaveAttribute('data-connected');

  // Closed in from the upper edge to the lower one, but for the cell that has to stay open.
  const box = (await hero.boundingBox())!;
  await page.mouse.move(740, box.y + 5);
  await page.mouse.down();
  await page.mouse.move(740, box.y + box.height - 5, { steps: 20 });
  await expect(hero).not.toHaveAttribute('data-connected');
  await page.mouse.up();
  await apply.hover();
  await expect(hero).toHaveAttribute('data-connected');
});

test('both search methods lead to the main button', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  const hero = page.locator('main section').first();
  const readout = page.getByText(/steps, found after checking/);
  await expect(async () => {
    await page.mouse.move(740, 40);
    await hero.getByRole('link', { name: 'Apply to join' }).hover();
    await expect(readout).toBeVisible({ timeout: 250 });
  }).toPass();
  const steps = /^\d+ steps/.exec((await readout.textContent())!)![0];

  for (const name of ['Breadth-first search', 'A* search', 'Reset walls']) {
    // From a spot of its own each time, which must not stay the target.
    await page.mouse.move(1100, 300);
    await expect(hero).not.toHaveAttribute('data-connected');
    const control = page.getByRole('button', { name });
    await control.hover();
    await expect(hero).toHaveAttribute('data-connected');
    await control.click();
    await expect(hero).toHaveAttribute('data-connected');
    await expect(readout).toContainText(steps);
  }
});

test('nothing jumps on the way down', async ({ page }) => {
  await page.addInitScript(() => {
    const shifts = window as unknown as { shift: number };
    shifts.shift = 0;
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        shifts.shift += (entry as unknown as { value: number }).value;
      }
    }).observe({ type: 'layout-shift', buffered: true });
  });
  await page.goto('/');
  const cta = page.getByRole('heading', { name: /Come and build with us/ });
  await cta.scrollIntoViewIfNeeded();
  await expect(cta.locator('xpath=ancestor::section')).toHaveCSS(
    'opacity',
    '1',
  );
  expect(
    await page.evaluate(() => (window as unknown as { shift: number }).shift),
  ).toBeLessThan(0.1);
});

test('the bar stays, and the Events card lies flat once it is scrolled to', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  const bar = page.locator('header [data-over]');
  await expect(bar).toHaveAttribute('data-over', 'dark');
  const top = (await bar.boundingBox())!.y;
  const card = page.locator('.tilt-in > *');
  test.skip((await card.count()) === 0, 'No events or event types');
  await expect(card).not.toHaveCSS('transform', 'none');
  await card.evaluate((one) =>
    window.scrollTo(0, one.getBoundingClientRect().top + window.scrollY),
  );
  expect((await bar.boundingBox())!.y).toBe(top);
  const width = (await card.boundingBox())!.width;
  expect(width).toBeCloseTo(
    await card.evaluate((one: HTMLElement) => one.offsetWidth),
    0,
  );
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(card).toHaveCSS('transform', 'none');
  // Light over the page itself.
  await card.evaluate((one) =>
    window.scrollBy(0, one.getBoundingClientRect().bottom),
  );
  await expect(bar).toHaveAttribute('data-over', 'page');
});

test('an event and the way to all events rise on glass under the pointer', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  const events = page.locator('.ember');
  const row = events.locator('li a[href^="/events/"]').first();
  test.skip((await row.count()) === 0, 'No events');
  const pane = row.locator('.glass');
  await expect(pane).toHaveCSS('opacity', '0');
  await row.hover();
  await expect(pane).toHaveCSS('opacity', '1');
  await expect(row.locator('.glass-lift')).toHaveCSS('translate', '0px -4px');
  // The pane is as large as the row, with the date and the place.
  expect((await pane.boundingBox())!.width).toBeGreaterThanOrEqual(
    (await row.boundingBox())!.width,
  );
  const all = events.getByText('All events').first();
  await all.hover();
  await expect(all).toHaveCSS('translate', '0px -4px');
  await expect(pane).toHaveCSS('opacity', '0');
});

test('the logos move to the right until someone stops them', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  const strip = page.locator('.strip');
  test.skip((await strip.count()) === 0, 'No sponsors or partners');
  await strip.evaluate((one) => one.scrollIntoView());
  const left = async () => (await strip.boundingBox())!.x;
  const before = await left();
  await expect.poll(left).toBeGreaterThan(before + 20);
  await page.getByRole('button', { name: 'Stop the moving logos' }).click();
  await expect(strip).toHaveCSS('animation-play-state', 'paused');
  await page.getByRole('button', { name: 'Move the logos again' }).click();
  await expect(strip).toHaveCSS('animation-play-state', 'running');
  // Only one set of logos can be reached with the keyboard.
  await expect(strip.locator('ul:not([inert])')).toHaveCount(1);
});
