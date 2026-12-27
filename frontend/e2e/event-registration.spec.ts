import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';

// Phase 23 (plan.md; ADR 0024). Needs the backend on API_BASE_URL with the seed applied, and
// E2E_ADMIN_* (Super Admin) and E2E_MEMBER_* (a plain member), dev/test accounts.
const ADMIN = [process.env.E2E_ADMIN_EMAIL, process.env.E2E_ADMIN_PASSWORD];
const MEMBER = [process.env.E2E_MEMBER_EMAIL, process.env.E2E_MEMBER_PASSWORD];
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

async function signIn(page: Page, [email, password]: (string | undefined)[]) {
  await page.goto('/login?next=/');
  await page.getByLabel('Email').fill(email!);
  await page.getByLabel('Password').fill(password!);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).toHaveURL('/', { timeout: 30_000 });
}

test('registering fills an event until it is full', async ({
  page,
  browser,
}) => {
  test.skip(
    !ADMIN[0] || !ADMIN[1] || !MEMBER[0] || !MEMBER[1],
    'E2E_ADMIN_* or E2E_MEMBER_* not set',
  );
  test.setTimeout(150_000);
  await signIn(page, ADMIN);
  const api = async (method: string, path: string, data?: object) => {
    const response = await page.request.fetch(`/api/proxy/v1/admin${path}`, {
      method,
      data,
      headers: { Origin: new URL(page.url()).origin },
    });
    expect(response.ok()).toBe(true);
    return response.status() === 204 ? null : response.json();
  };
  const [category] = await api('GET', '/event-categories');
  const start = Date.now() + 20 * 86_400_000;
  const { id, slug } = await api('POST', '/events', {
    title: `Test Registration ${Date.now()}`,
    categoryId: category.id,
    startAt: new Date(start).toISOString(),
    endAt: new Date(start + 3_600_000).toISOString(),
    venue: 'Room 301',
  });
  const visitor = await browser.newContext({ reducedMotion: 'reduce' });
  const member = await browser.newContext({ reducedMotion: 'reduce' });
  try {
    await api('POST', `/events/${id}/publish`);
    const guest = await visitor.newPage();
    expect((await guest.goto(`/events/${slug}/register`))?.status()).toBe(404);

    await page.goto(`/dashboard/events/${id}`);
    await page.getByRole('tab', { name: 'Registration' }).click();
    await page.getByText('People can register on the website').click();
    await page.getByLabel('Number of places').fill('2');
    await page.getByLabel('Department', { exact: true }).uncheck();
    await expectSound(page);
    await page
      .getByRole('button', { name: 'Save registration settings' })
      .click();
    await expect(
      page.getByText('Registration settings saved').first(),
    ).toBeVisible();

    await guest.setViewportSize({ width: 375, height: 800 });
    await guest.goto(`/events/${slug}`);
    await expect(guest.getByText('2 of 2 places left')).toBeVisible();
    await expectSound(guest);
    await guest.getByRole('link', { name: 'Register', exact: true }).click();
    await expect(guest.getByLabel('Full name')).toBeVisible();
    await expect(guest.getByLabel(/Department/)).toHaveCount(0);
    await expectSound(guest);
    await guest.getByLabel('Full name').fill('Guest Person');
    await guest.getByLabel('Email').fill(`guest-${Date.now()}@example.org`);
    await guest.waitForTimeout(3_100); // A person needs longer than the API's minimum.
    await guest.getByRole('button', { name: 'Register' }).click();
    await expect(
      guest.getByRole('heading', { name: 'You are registered' }),
    ).toBeFocused();
    await expectSound(guest);

    // A second visitor has the form open while the member takes the last place.
    await guest.goto(`/events/${slug}/register`);
    await guest.getByLabel('Full name').fill('Late Person');
    await guest.getByLabel('Email').fill(`late-${Date.now()}@example.org`);

    const mine = await member.newPage();
    await signIn(mine, MEMBER);
    await mine.goto(`/events/${slug}/register`);
    await expect(mine.getByLabel('Full name')).not.toHaveValue('');
    await expect(mine.getByLabel('Email')).toHaveValue(MEMBER[0]!);
    await mine.waitForTimeout(3_100);
    await mine.getByRole('button', { name: 'Register' }).click();
    await expect(
      mine.getByRole('heading', { name: 'You are registered' }),
    ).toBeVisible();

    await guest.getByRole('button', { name: 'Register' }).click();
    await expect(
      guest.getByRole('heading', { name: 'All places are taken' }),
    ).toBeVisible();
    await guest.goto(`/events/${slug}`);
    await expect(guest.getByText('All places taken')).toBeVisible();

    await page.goto(`/dashboard/events/${id}/registrations`);
    await expect(page.getByText('Guest Person')).toBeVisible();
    await expect(page.getByText('2 of 2 places taken')).toBeVisible();
    await expectSound(page);
    const download = page.waitForEvent('download');
    await page.getByRole('link', { name: 'Download as a spreadsheet' }).click();
    expect((await download).suggestedFilename()).toBe(
      `${slug}-registrations.csv`,
    );

    // EVT-18..20: who came, from the registrations and by hand; then named on the public page.
    await page.getByLabel('Select everyone on this page').check();
    await page.getByRole('button', { name: 'Confirm they took part' }).click();
    await expect(page.getByText('2 people confirmed').first()).toBeVisible();
    await expect(page.getByText('Not confirmed')).toHaveCount(0);
    await page.goto(`/dashboard/events/${id}`);
    await page.getByRole('tab', { name: 'Participants' }).click();
    await expect(page.getByText('Guest Person')).toBeVisible();
    await page.getByRole('button', { name: 'Add people' }).click();
    await page.getByLabel('They took part as').selectOption('JUDGE');
    await page.getByLabel('Guest name').fill('Dr. Judge');
    await page.getByRole('button', { name: 'Add guest to the list' }).click();
    await expectSound(page);
    await page.getByRole('button', { name: 'Add to the event' }).click();
    await expect(page.getByText('1 person added').first()).toBeVisible();
    await page.getByText('Name them on the event page').click();
    await expect(page.getByText('Names are shown').first()).toBeVisible();
    await expectSound(page);
    await expect(async () => {
      await guest.goto(`/events/${slug}`);
      await expect(guest.getByText('3 people')).toBeVisible({ timeout: 2_000 });
      await expect(
        guest.getByRole('heading', { name: 'Who took part' }),
      ).toBeVisible({ timeout: 2_000 });
    }).toPass({ timeout: 30_000 });
    // A guest is counted, never named.
    await expect(guest.getByText('Guest Person')).toHaveCount(0);
    await expectSound(guest);
  } finally {
    await api('DELETE', `/events/${id}`);
    await visitor.close();
    await member.close();
  }
});
