import AxeBuilder from '@axe-core/playwright';
import { type Browser, expect, type Page, test } from '@playwright/test';
import jsQR from 'jsqr';

// Phases 30 to 32 (plan.md; ADR 0030, 0031). Needs the backend on API_BASE_URL with the seed and the
// demo data, E2E_ADMIN_* (Super Admin), and the frontend and backend sharing PROXY_SHARED_SECRET.
// Certificates are never deleted, so every run leaves the ones it issued, on an archived event.
const ADMIN = [process.env.E2E_ADMIN_EMAIL, process.env.E2E_ADMIN_PASSWORD];
const WCAG = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'];
const UNKNOWN = '0'.repeat(26);

test.use({ contextOptions: { reducedMotion: 'reduce' } });

async function expectSound(page: Page) {
  // The sidebar folds away a moment after the window has become narrow.
  await expect
    .poll(() =>
      page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    )
    .toBe(true);
  const results = await new AxeBuilder({ page }).withTags(WCAG).analyze();
  expect(results.violations).toEqual([]);
}

/** Scans the QR code the page shows, as a phone would. */
async function scan(page: Page): Promise<string | undefined> {
  const image = page.getByRole('img', { name: /^QR code/ }).first();
  const pixels = await image.evaluate((img: HTMLImageElement) => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 400;
    const context = canvas.getContext('2d')!;
    context.fillStyle = '#fff';
    context.fillRect(0, 0, 400, 400);
    context.drawImage(img, 0, 0, 400, 400);
    return [...context.getImageData(0, 0, 400, 400).data];
  });
  return jsQR(new Uint8ClampedArray(pixels), 400, 400)?.data;
}

const newVisitor = async (browser: Browser) =>
  (await browser.newContext({ reducedMotion: 'reduce' })).newPage();

for (const width of [375, 1280]) {
  test(`verifying at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/verify');
    await expect(
      page.getByRole('heading', { level: 1, name: 'Verify a certificate' }),
    ).toBeVisible();
    await expectSound(page);
    await page.getByLabel('Verification code').fill('CERT-000001');
    await page.getByRole('button', { name: 'Check certificate' }).click();
    const input = page.getByLabel('Verification code');
    await expect(input).toHaveAttribute('aria-invalid', 'true');
    await expect(input).toHaveValue('CERT-000001');
    await expect(input).toBeFocused();
    await expectSound(page);

    // Typed in small letters, with dashes and an O for a zero.
    await input.fill(`ooooo-${UNKNOWN.slice(5).toLowerCase()}`);
    await page.getByRole('button', { name: 'Check certificate' }).click();
    await expect(page).toHaveURL(`/verify/${UNKNOWN}`);
    await expect(
      page.getByRole('heading', { name: 'We do not know this certificate' }),
    ).toBeVisible();
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
      'content',
      /noindex/,
    );
    await expectSound(page);
  });
}

test('twenty at once, one revoked, and everyone can check them', async ({
  page,
  browser,
}) => {
  test.skip(!ADMIN[0] || !ADMIN[1], 'E2E_ADMIN_* not set');
  test.setTimeout(180_000);
  await page.goto('/login?next=/');
  await page.getByLabel('Email').fill(ADMIN[0]!);
  await page.getByLabel('Password').fill(ADMIN[1]!);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).toHaveURL('/', { timeout: 30_000 });
  const api = async (method: string, path: string, data?: object) => {
    const response = await page.request.fetch(`/api/proxy/v1${path}`, {
      method,
      data,
      headers: { Origin: new URL(page.url()).origin },
    });
    expect(response.ok(), `${method} ${path}`).toBe(true);
    return response.status() === 204 ? null : response.json();
  };

  // An event that is over, with 20 members on record; the admin is one of them.
  const title = `Test Certificates ${Date.now()}`;
  const [category] = await api('GET', '/admin/event-categories');
  const start = Date.now() - 20 * 86_400_000;
  const { id: eventId } = await api('POST', '/admin/events', {
    title,
    categoryId: category.id,
    startAt: new Date(start).toISOString(),
    endAt: new Date(start + 3_600_000).toISOString(),
    venue: 'Room 301',
  });
  const { items: members } = (await api(
    'GET',
    '/admin/members?pageSize=100',
  )) as { items: { id: string }[] };
  const { member: me } = await api('GET', '/me/session');
  const mine = { id: (me as { id: string }).id };
  const others = members.filter(({ id }) => id !== mine.id);
  const add = (role: string, some: { id: string }[]) =>
    api('POST', `/admin/events/${eventId}/participations`, {
      role,
      people: some.map(({ id }) => ({ memberId: id })),
    });
  await add('PARTICIPANT', [mine, ...others.slice(0, 11)]);
  await add('VOLUNTEER', others.slice(0, 8));

  await page.goto('/dashboard/certificates');
  await expect(
    page.getByRole('heading', { level: 1, name: 'Certificates' }),
  ).toBeVisible();
  await expectSound(page);
  await page.getByRole('link', { name: 'Issue for an event' }).click();
  await page.getByLabel('Search events').fill(title);
  await page.getByRole('radio', { name: title }).check();
  await expectSound(page);
  await page.getByRole('button', { name: 'Next: people' }).click();
  await page.getByLabel('Everyone (20)').check();
  await expect(page.getByText('20 chosen')).toBeVisible();
  await page.setViewportSize({ width: 375, height: 800 });
  await expectSound(page);
  await page.getByRole('button', { name: 'Next: check' }).click();
  await expect(page.getByText('Volunteer (8)')).toBeVisible();
  await expectSound(page);
  await page.getByRole('button', { name: 'Issue 20 certificates' }).click();
  await expect(
    page.getByText(`20 certificates issued for ${title}`),
  ).toBeVisible();
  await expectSound(page);

  // Every one of them verifies, for anyone.
  const { items: issued } = (await api(
    'GET',
    `/admin/certificates?eventId=${eventId}&pageSize=100`,
  )) as { items: { id: string }[] };
  expect(issued).toHaveLength(20);
  for (const { id } of issued) {
    const { verificationCode } = await api('GET', `/admin/certificates/${id}`);
    expect(await api('GET', `/certificates/${verificationCode}`)).toMatchObject(
      { status: 'VALID', event: title },
    );
  }

  // Their own page: the scanned QR code leads to a valid result, and the document downloads.
  await page.goto('/me/certificates');
  const card = page.getByRole('article').filter({ hasText: title });
  await expect(card).toBeVisible();
  await expectSound(page);
  const [file] = await Promise.all([
    page.waitForEvent('download'),
    card.getByRole('link', { name: /^Download/ }).click(),
  ]);
  expect(file.suggestedFilename()).toMatch(/^certificate-.*\.pdf$/);
  const address = await scan(page);
  expect(address).toMatch(/\/verify\/[0-9A-Z]{26}$/);
  const path = new URL(address!).pathname;
  const visitor = await newVisitor(browser);
  await visitor.setViewportSize({ width: 375, height: 800 });
  await visitor.goto(path);
  await expect(
    visitor.getByRole('heading', { name: 'This certificate is valid' }),
  ).toBeVisible();
  await expect(visitor.getByText(title)).toBeVisible();
  await expectSound(visitor);

  // Revoked in the dashboard, revoked everywhere.
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/dashboard/certificates');
  await page.getByLabel('Name, title or code').fill(path.split('/').at(-1)!);
  const found = page.getByRole('button', {
    name: /^Certificate of Participation/,
  });
  await expect(found).toHaveCount(1);
  await found.click();
  await page.getByRole('button', { name: 'Revoke', exact: true }).click();
  await page.getByLabel('Why is it revoked?').fill('Only a test.');
  await expectSound(page);
  await page.getByRole('button', { name: 'Revoke certificate' }).click();
  await expect(page.getByText('Only a test.')).toBeVisible();
  expect((await visitor.reload())?.status()).toBe(200);
  await expect(
    visitor.getByRole('heading', { name: 'This certificate was revoked' }),
  ).toBeVisible();
  expect(await visitor.content()).not.toContain('Only a test.');
  await expectSound(visitor);
  await page.goto('/me/certificates');
  await expect(card.getByText('Revoked', { exact: true })).toBeVisible();
  await expect(card.getByRole('link')).toHaveCount(0);

  await api('DELETE', `/admin/events/${eventId}`);
});

test('a profile lists certificates with the way to check them', async ({
  page,
}) => {
  const answer = await page.request.get(
    `/api/proxy/v1/certificates/DEM0${'1'.padStart(22, '0')}`,
  );
  test.skip(
    ((await answer.json()) as { status: string }).status !== 'VALID',
    'demo data not loaded',
  );
  await page.goto('/achievements');
  await page.getByRole('article').first().getByRole('link').click();
  await expect(
    page.getByRole('heading', { level: 2, name: 'Certificates' }),
  ).toBeVisible();
  await expect(
    page.getByRole('listitem').filter({ hasText: 'Certificate ·' }).first(),
  ).toBeVisible();
  await expectSound(page);
  await page
    .getByRole('link', { name: /^Verify Certificate/ })
    .first()
    .click();
  await expect(
    page.getByRole('heading', { name: 'This certificate is valid' }),
  ).toBeVisible();
});

// Last on purpose: it uses up the minute's allowance of this address.
test('guessing codes ends in a plain message', async ({ page }) => {
  for (let i = 0; i < 40; i += 1) {
    await page.request.get(`/api/proxy/v1/certificates/${UNKNOWN}`);
  }
  await page.goto(`/verify/${UNKNOWN}`);
  await expect(page.getByText(/Wait a minute/)).toBeVisible();
});
