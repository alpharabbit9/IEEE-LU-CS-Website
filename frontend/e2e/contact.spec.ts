import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';

// Phase 13 (plan.md; ADR 0015). Needs the backend on API_BASE_URL with the seed applied and the
// same PROXY_SHARED_SECRET on both sides. The inbox journey needs a Super Admin in E2E_ADMIN_*
// (dev/test only). Messages stay in the test database: the application never deletes one.
const ADMIN_EMAIL = process.env.E2E_ADMIN_EMAIL;
const ADMIN_PASSWORD = process.env.E2E_ADMIN_PASSWORD;
const WCAG = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'];

test.use({ contextOptions: { reducedMotion: 'reduce' } });

/** Each test is a visitor of its own, so the five-messages limit never carries over. */
test.beforeEach(async ({ page }) => {
  const part = () => Math.floor(Math.random() * 254) + 1;
  await page.setExtraHTTPHeaders({
    'x-forwarded-for': `10.${part()}.${part()}.${part()}`,
  });
});

async function expectNoAxeViolations(page: Page) {
  const results = await new AxeBuilder({ page }).withTags(WCAG).analyze();
  expect(results.violations).toEqual([]);
}

async function fill(page: Page, subject: string) {
  await page.getByLabel('Your name').fill('E2E Visitor');
  await page
    .getByRole('textbox', { name: 'Email' })
    .fill('visitor@example.org');
  await page.getByLabel('Subject').fill(subject);
  await page
    .getByLabel('Message')
    .fill('<b>Hello</b>, this is a message from the browser test.');
}

for (const width of [375, 1280]) {
  test(`/contact at ${width}px: errors by the fields, no sideways scroll, axe clean`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/contact');
    await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
    await expectNoAxeViolations(page);
    await page.getByRole('button', { name: 'Send message' }).click();
    await expect(page.getByLabel('Your name')).toBeFocused();
    await expect(page.getByText('Enter your name.')).toBeVisible();
    await expectNoAxeViolations(page);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true);
  });
}

test('a visitor’s message arrives in the inbox as plain text', async ({
  page,
}) => {
  test.skip(!ADMIN_EMAIL || !ADMIN_PASSWORD, 'E2E_ADMIN_* not set');
  test.setTimeout(120_000);
  const subject = `E2E question ${Date.now()}`;
  await page.goto('/contact');
  await fill(page, subject);
  await page.waitForTimeout(3_100); // faster than this counts as a script
  await page.getByRole('button', { name: 'Send message' }).click();
  await expect(
    page.getByRole('heading', { name: 'Your message is on its way' }),
  ).toBeFocused();
  await expectNoAxeViolations(page);

  await page.goto('/login?next=/dashboard/contact-messages');
  await page.getByLabel('Email').fill(ADMIN_EMAIL!);
  await page.getByLabel('Password').fill(ADMIN_PASSWORD!);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await page.getByRole('button', { name: subject }).click({ timeout: 30_000 });
  const panel = page.getByRole('dialog');
  await expect(panel.getByText('<b>Hello</b>, this is')).toBeVisible();
  await expect(panel.getByText(/^Read, /)).toBeVisible();
  await expectNoAxeViolations(page);
  await panel.getByRole('button', { name: 'Mark as resolved' }).click();
  await expect(panel.getByText(/^Resolved, /)).toBeVisible();
});

test('the sixth message in a row is refused with an explanation', async ({
  page,
}) => {
  await page.goto('/contact');
  const statuses = await page.evaluate(async () => {
    const answers: number[] = [];
    for (let i = 0; i < 5; i++) {
      // The hidden field is filled, so nothing is stored; the limit counts it all the same.
      const response = await fetch('/api/proxy/v1/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'Limit',
          email: 'limit@example.org',
          subject: 'Limit',
          message: 'Counting to the limit.',
          extraInfo: 'x',
          elapsedMs: 9_000,
        }),
      });
      answers.push(response.status);
    }
    return answers;
  });
  expect(statuses).toEqual([204, 204, 204, 204, 204]);
  await fill(page, 'One too many');
  await page.getByRole('button', { name: 'Send message' }).click();
  await expect(page.getByText(/Try again in ten minutes/)).toBeVisible();
});
