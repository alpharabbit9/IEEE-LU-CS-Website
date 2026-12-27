import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';

// Phases 26 and 27 (plan.md; ADR 0026, 0027). Needs the backend on API_BASE_URL with the seed
// applied; the handover needs E2E_ADMIN_* (Super Admin). Positions are history and cannot be
// deleted, so a run leaves two sessions of long ago behind and removes its members.
const ADMIN = [process.env.E2E_ADMIN_EMAIL, process.env.E2E_ADMIN_PASSWORD];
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

for (const width of [375, 1280]) {
  test(`team and alumni pages at ${width}px are sound`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/team');
    await expect(
      page.getByRole('heading', { level: 1, name: 'Our team' }),
    ).toBeVisible();
    await expectSound(page);
    await page.getByRole('link', { name: 'Meet the alumni' }).click();
    await expect(page).toHaveURL('/alumni');
    await expect(
      page.getByRole('heading', { level: 1, name: 'Alumni' }),
    ).toBeVisible();
    await expectSound(page);
    await page.getByLabel('Name').fill('zzz-nobody');
    await page.getByRole('button', { name: 'Search' }).click();
    await expect(page.getByText('No alumni match this search.')).toBeVisible();
  });
}

test('an unknown session is a 404', async ({ page }) => {
  expect((await page.goto('/team/1801-1802'))?.status()).toBe(404);
});

test('a handover keeps the old committee and builds the journey', async ({
  page,
}) => {
  test.skip(!ADMIN[0] || !ADMIN[1], 'E2E_ADMIN_* not set');
  test.setTimeout(150_000);
  await page.goto('/login?next=/');
  await page.getByLabel('Email').fill(ADMIN[0]!);
  await page.getByLabel('Password').fill(ADMIN[1]!);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).toHaveURL('/', { timeout: 30_000 });
  const api = async (method: string, path: string, data?: object) => {
    const response = await page.request.fetch(`/api/proxy/v1/admin${path}`, {
      method,
      data,
      headers: { Origin: new URL(page.url()).origin },
    });
    expect(response.ok(), `${method} ${path}`).toBe(true);
    return response.status() === 204 ? null : response.json();
  };
  const organization = '/organization';
  const before = (await api('GET', organization)).sessions as {
    id: string;
    name: string;
    isCurrent: boolean;
  }[];
  const current = before.find(({ isCurrent }) => isCurrent);
  let year = 1950;
  const isTaken = (from: number) =>
    before.some(({ name }) => name === `${from}-${from + 1}`);
  while (isTaken(year) || isTaken(year + 1)) year += 1;
  const [old, next] = [`${year}-${year + 1}`, `${year + 1}-${year + 2}`];
  const stamp = Date.now();
  const [ada, ben] = [`Ada Test ${stamp}`, `Ben Test ${stamp}`];
  const members = [
    await api('POST', '/members', { fullName: ada, status: 'ACTIVE' }),
    await api('POST', '/members', { fullName: ben, status: 'ACTIVE' }),
  ];

  const addSession = async (from: number) => {
    await page.getByRole('tab', { name: 'Sessions' }).click();
    await page
      .getByRole('button', { name: /^Add (a|the first) session$/ })
      .click();
    await page.getByLabel('First day of the session').fill(`${from}-07-01`);
    await page.getByLabel('Last day of the session').fill(`${from + 1}-06-30`);
    await page.getByRole('button', { name: 'Add session' }).click();
    const name = `${from}-${from + 1}`;
    await page.getByRole('button', { name: `Make ${name} current` }).click();
    await page
      .getByRole('alertdialog')
      .getByRole('button', { name: 'Make current' })
      .click();
    await expect(
      page.getByRole('button', { name: `Make ${name} current` }),
    ).toHaveCount(0);
  };
  const assign = async (session: string, name: string) => {
    await page.getByRole('tab', { name: 'Committee' }).click();
    await page
      .getByLabel('Session', { exact: true })
      .selectOption({ label: session });
    await page.getByRole('button', { name: 'Assign a position' }).click();
    const dialog = page.getByRole('dialog', { name: 'Assign a position' });
    await dialog.getByLabel('Member').fill(name);
    await dialog.getByText(name).first().click();
    await dialog.getByLabel('Position', { exact: true }).selectOption({
      index: 1,
    });
    await dialog.getByRole('button', { name: 'Assign position' }).click();
    await expect(dialog).toHaveCount(0);
    await expect(page.getByRole('link', { name })).toBeVisible();
  };

  try {
    await page.goto('/dashboard/committee');
    await addSession(year);
    await assign(old, ada);
    await expectSound(page);

    await page.getByRole('button', { name: 'End all positions' }).click();
    const confirm = page.getByRole('alertdialog');
    await expect(confirm.getByLabel('Last day')).toHaveValue(
      `${year + 1}-06-30`,
    );
    await confirm.getByRole('button', { name: 'End all positions' }).click();
    await expect(
      page
        .getByRole('tabpanel')
        .getByRole('heading', { name: 'Ended', exact: true }),
    ).toBeVisible();

    await addSession(year + 1);
    await assign(next, ben);

    await page.goto('/team');
    await expect(
      page.getByRole('link', { name: new RegExp(ben) }),
    ).toBeVisible();
    await expect(page.getByText(ada)).toHaveCount(0);
    await page
      .getByRole('navigation', { name: 'Committees by session' })
      .getByRole('link', { name: old })
      .click();
    await expect(page).toHaveURL(`/team/${old}`);
    await page.getByRole('link', { name: new RegExp(ada) }).click();
    await expect(
      page.getByRole('heading', { level: 1, name: ada }),
    ).toBeVisible();
    const journey = page
      .getByRole('listitem')
      .filter({ hasText: 'Position ·' });
    await expect(journey).toContainText(
      `1 July ${year} to 30 June ${year + 1}`,
    );
    await expect(page.getByText('Present', { exact: true })).toBeVisible();
    await expectSound(page);

    await page.goto(`/dashboard/members/${members[0].id}`);
    await expect(
      page.getByRole('region', { name: 'Positions of this member' }),
    ).toContainText(old);
  } finally {
    if (current) {
      await api('POST', `${organization}/sessions/${current.id}/current`);
    }
    for (const { id } of members) await api('DELETE', `/members/${id}`);
  }
});
