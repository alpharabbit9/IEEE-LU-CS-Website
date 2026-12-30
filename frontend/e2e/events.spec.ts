import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';

// Phase 21 (plan.md; ADR 0021). Needs the backend on API_BASE_URL with the seed applied. The journey
// needs E2E_ADMIN_* (Super Admin), a dev/test account; it archives what it adds.
const EMAIL = process.env.E2E_ADMIN_EMAIL;
const PASSWORD = process.env.E2E_ADMIN_PASSWORD;
const WCAG = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'];

test.use({ contextOptions: { reducedMotion: 'reduce' } });

async function expectSound(page: Page) {
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  const results = await new AxeBuilder({ page }).withTags(WCAG).analyze();
  expect(results.violations).toEqual([]);
}

/** A `datetime-local` value some days from now. */
const inDays = (days: number, time: string) =>
  `${new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10)}T${time}`;

for (const width of [375, 1280]) {
  test(`/events at ${width}px: sound, and filters live in the address`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/events');
    await expectSound(page);
    await page.getByRole('link', { name: 'Completed', exact: true }).click();
    await expect(page).toHaveURL('/events?status=completed');
    await page.getByLabel('Category').selectOption('conference');
    await page.getByRole('button', { name: 'Filter' }).click();
    await expect(page).toHaveURL(/status=completed.*category=conference/);
    await expect(
      page.getByRole('link', { name: 'Completed', exact: true }),
    ).toHaveAttribute('aria-current', 'page');
    // Shareable: a fresh visit shows the same view.
    await page.reload();
    await expect(page.getByLabel('Category')).toHaveValue('conference');
    await expectSound(page);
  });
}

test('the list on the Events card of Home leads to one kind of event', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  const list = page.getByRole('navigation', { name: 'Event categories' });
  const trigger = list.getByRole('button', { name: 'All events' });
  await expect(list.getByRole('link')).toHaveCount(0);
  await trigger.focus();
  // Again until the script listens.
  await expect(async () => {
    await page.keyboard.press('ArrowDown');
    await expect(list.getByRole('link', { name: 'All events' })).toBeFocused({
      timeout: 250,
    });
  }).toPass();
  await page.keyboard.press('Escape');
  await expect(trigger).toBeFocused();
  await trigger.click();
  await list.getByRole('link', { name: 'Workshop' }).click();
  await expect(page).toHaveURL('/events?category=workshop');
});

test('an event goes from draft to published to archived', async ({ page }) => {
  test.skip(!EMAIL || !PASSWORD, 'E2E_ADMIN_* not set');
  test.setTimeout(120_000);
  await page.goto('/login?next=/');
  await page.getByLabel('Email').fill(EMAIL!);
  await page.getByLabel('Password').fill(PASSWORD!);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).toHaveURL('/', { timeout: 30_000 });

  const title = `Test Event ${Date.now()}`;
  let id = '';
  try {
    await page.goto('/dashboard/events');
    await expect(
      page.getByRole('heading', { level: 1, name: 'Events' }),
    ).toBeVisible();
    await expectSound(page);
    await page.getByRole('link', { name: 'Add an event' }).click();
    // The list has a "Title or venue" field too: wait for the form.
    await expect(
      page.getByRole('heading', { level: 1, name: 'Add an event' }),
    ).toBeVisible();
    await page.getByLabel('Title').fill(title);
    await page.getByLabel('Category').selectOption({ label: 'Conference' });
    await page.getByLabel('Starts').fill(inDays(20, '10:00'));
    await page.getByLabel('Ends').fill(inDays(20, '12:00'));
    await page.getByRole('textbox', { name: 'Description' }).fill('Welcome!');
    await expectSound(page);
    await page.getByRole('button', { name: 'Add as draft' }).click();
    await expect(page).toHaveURL(/\/dashboard\/events\/[0-9a-f-]{36}$/);
    id = page.url().split('/').pop()!;

    const { slug } = await (
      await page.request.get(`/api/proxy/v1/admin/events/${id}`)
    ).json();
    expect((await page.goto(`/events/${slug}`))?.status()).toBe(404);

    await page.goto(`/dashboard/events/${id}`);
    await page.getByRole('button', { name: 'Publish' }).click();
    await expect(page.getByText(/Enter a venue/)).toBeVisible();
    await page.getByLabel('Venue').fill('Room 301');
    await page.getByRole('button', { name: 'Save changes' }).click();
    await expect(page.getByText('Changes saved').first()).toBeVisible();

    await page.getByRole('tab', { name: 'Speakers' }).click();
    await page.getByRole('button', { name: 'Add a speaker' }).click();
    const dialog = page.getByRole('dialog');
    await dialog.getByLabel('Name').fill('Dr. Test Guest');
    await expectSound(page);
    await dialog.getByRole('button', { name: 'Add speaker' }).click();
    await expect(page.getByText('Dr. Test Guest').first()).toBeVisible();
    await page.getByRole('button', { name: 'Publish' }).click();
    await expect(page.getByText('Event published').first()).toBeVisible();

    await page.goto('/events?status=upcoming&category=conference');
    await page.getByRole('link', { name: title }).click();
    await expect(page).toHaveURL(`/events/${slug}`);
    await expect(page.getByText('Upcoming', { exact: true })).toBeVisible();
    await expect(page.getByText('Dr. Test Guest')).toBeVisible();
    await expectSound(page);

    await page.goto('/dashboard/events/categories');
    await expect(page.getByText('Conference').first()).toBeVisible();
    await expectSound(page);

    await page.goto(`/dashboard/events/${id}`);
    await page.getByRole('button', { name: 'Archive' }).click();
    await page.getByRole('button', { name: 'Archive event' }).click();
    await expect(
      page.getByRole('button', { name: 'Restore event' }),
    ).toBeVisible();
    expect((await page.goto(`/events/${slug}`))?.status()).toBe(404);
  } finally {
    if (id) {
      await page.request.delete(`/api/proxy/v1/admin/events/${id}`, {
        headers: { Origin: new URL(page.url()).origin },
      });
    }
  }
});
