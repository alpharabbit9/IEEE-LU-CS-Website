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
      'Building the Next Generation of Computing Leaders',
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

test('the hero leads to About and Join, in that order by keyboard', async ({
  page,
}) => {
  await page.goto('/');
  const explore = page.getByRole('link', { name: 'Explore Chapter' });
  await explore.focus();
  await page.keyboard.press('Tab');
  await expect(
    page.getByRole('main').getByRole('link', { name: 'Join Us' }).first(),
  ).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL('/join');
  await page.goto('/');
  await explore.click();
  await expect(page).toHaveURL('/about');
});

test('sections appear as they are scrolled to, and nothing jumps', async ({
  page,
}) => {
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
  const cta = page.getByRole('heading', { name: /Ready to become part/ });
  await cta.scrollIntoViewIfNeeded();
  await expect(cta.locator('xpath=ancestor::section')).toHaveCSS(
    'opacity',
    '1',
  );
  expect(
    await page.evaluate(() => (window as unknown as { shift: number }).shift),
  ).toBeLessThan(0.1);
});
