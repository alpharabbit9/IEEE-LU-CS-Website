import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';

// Phase 10 (plan.md; ADR 0012). Needs the backend on API_BASE_URL with the seed applied. The
// editing journey needs a Super Admin in E2E_ADMIN_EMAIL / E2E_ADMIN_PASSWORD (dev/test only); it
// puts the saved text back afterwards.
const ADMIN_EMAIL = process.env.E2E_ADMIN_EMAIL;
const ADMIN_PASSWORD = process.env.E2E_ADMIN_PASSWORD;
const WCAG = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'];
const ABOUT_API = '/api/proxy/v1/admin/settings/about';

test.use({ contextOptions: { reducedMotion: 'reduce' } });

async function expectNoAxeViolations(page: Page) {
  const results = await new AxeBuilder({ page }).withTags(WCAG).analyze();
  expect(results.violations).toEqual([]);
}

for (const width of [375, 1280]) {
  test(`/about at ${width}px: the nine cards, no sideways scroll, axe clean`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/about');
    await expect(page).toHaveTitle(/^About · /);
    await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
    const cards = page
      .locator('section')
      .filter({ has: page.getByRole('heading', { name: 'What we do' }) })
      .getByRole('listitem');
    await expect(cards).toHaveCount(9);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true);
    await expectNoAxeViolations(page);
  });
}

test('the header and the footer both link to the page', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/about');
  await expect(
    page
      .getByRole('navigation', { name: 'Main' })
      .getByRole('link', { name: 'About' }),
  ).toHaveAttribute('aria-current', 'page');
  await expect(
    page.getByRole('contentinfo').getByRole('link', { name: 'About' }),
  ).toBeVisible();
});

test.describe('scroll reveal', () => {
  test.use({ contextOptions: { reducedMotion: 'no-preference' } });

  test('every card ends up visible after scrolling to it', async ({ page }) => {
    await page.goto('/about');
    const last = page.getByRole('heading', {
      name: 'Professional Development',
    });
    await last.scrollIntoViewIfNeeded();
    await expect(last.locator('xpath=ancestor::li')).toHaveCSS('opacity', '1');
  });
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('the content is all there', async ({ page }) => {
    await page.goto('/about');
    await expect(
      page.getByRole('heading', { name: 'Professional Development' }),
    ).toBeVisible();
  });
});

test('a Super Admin edits by keyboard, previews, saves, and the page shows it', async ({
  page,
}) => {
  test.skip(!ADMIN_EMAIL || !ADMIN_PASSWORD, 'E2E_ADMIN_* not set');
  test.setTimeout(120_000);
  await page.goto('/login?next=/');
  await page.getByLabel('Email').fill(ADMIN_EMAIL!);
  await page.getByLabel('Password').fill(ADMIN_PASSWORD!);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).toHaveURL('/', { timeout: 30_000 });

  const before = await (await page.request.get(ABOUT_API)).json();
  const text = `E2E vision ${Date.now()}`;
  try {
    await page.goto('/dashboard/settings/about');
    const vision = page.getByRole('textbox', { name: 'Vision' });
    await vision.focus();
    await page.keyboard.press('ControlOrMeta+End');
    await page.keyboard.press('ControlOrMeta+b');
    await page.keyboard.type(text);
    await expectNoAxeViolations(page);

    await page.getByRole('button', { name: 'Preview' }).click();
    await expect(
      page.getByRole('region', { name: 'Preview' }).getByText(text),
    ).toBeVisible();
    await page.getByRole('button', { name: 'Save changes' }).click();
    await expect(page.getByText('All changes saved.')).toBeVisible({
      timeout: 30_000,
    });

    await page.goto('/about');
    await expect(page.locator('strong', { hasText: text })).toBeVisible();
  } finally {
    const { activities, ...sections } = before;
    delete sections.updatedAt;
    const restored = await page.request.put(ABOUT_API, {
      headers: { origin: new URL(page.url()).origin },
      data: {
        ...sections,
        activities: activities
          .filter((a: { description: string | null }) => a.description)
          .map(
            ({ key, description }: { key: string; description: string }) => ({
              key,
              description,
            }),
          ),
      },
    });
    expect(restored.status()).toBe(200);
  }
});
