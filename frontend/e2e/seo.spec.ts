import { expect, test } from '@playwright/test';

// plan.md Phase 42, ADR 0039. Crawls what the sitemap lists, as a search engine would. Needs a
// website started with APP_ENV=production.
test('every address in the sitemap opens and describes itself', async ({
  request,
  baseURL,
}) => {
  test.setTimeout(120_000);
  const robots = await (await request.get('/robots.txt')).text();
  test.skip(!robots.includes('Sitemap:'), 'not started as production');
  const xml = await (await request.get('/sitemap.xml')).text();
  const urls = [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map(([, url]) => url);
  expect(urls.length).toBeGreaterThan(17);
  expect(new Set(urls).size).toBe(urls.length);

  // Every kind of page, and a few of each.
  const seen = new Map<string, number>();
  const sample = urls.filter((url) => {
    const parts = new URL(url).pathname.split('/');
    if (parts.length < 3) return true;
    seen.set(parts[1], (seen.get(parts[1]) ?? 0) + 1);
    return seen.get(parts[1])! <= 3;
  });
  const titles = new Set<string>();
  for (const url of sample) {
    const path = new URL(url).pathname;
    const answer = await request.get(path);
    expect(answer.status(), path).toBe(200);
    const html = await answer.text();
    const meta = (name: string) =>
      new RegExp(
        `<(?:meta|link) (?:name|property|rel)="${name}" (?:content|href)="([^"]+)"`,
      ).exec(html)?.[1];
    for (const name of [
      'description',
      'og:title',
      'og:description',
      'og:image',
      'twitter:card',
    ]) {
      expect(meta(name), `${name} of ${path}`).toBeTruthy();
    }
    expect(new URL(meta('canonical')!).pathname, path).toBe(path);
    expect(meta('robots') ?? '', path).not.toContain('noindex');
    titles.add(/<title>(.*?)<\/title>/.exec(html)![1]);
  }
  expect(titles.size).toBe(sample.length);
  expect(baseURL).toBeTruthy();
});

test('each kind of structured data is on its page', async ({ page }) => {
  const types = async (path: string) => {
    await page.goto(path);
    const found = page.locator('script[type="application/ld+json"]');
    return (await found.allTextContents()).map(
      (text) => (JSON.parse(text) as { '@type': string })['@type'],
    );
  };
  expect(await types('/')).toEqual(['Organization']);
  for (const [list, type] of [
    ['events', 'Event'],
    ['posts', 'Article'],
    ['members', 'Person'],
  ]) {
    await page.goto(`/${list}`);
    const first = page.locator(`main a[href^="/${list}/"]`).first();
    const path = (await first.getAttribute('href'))!;
    expect(await types(path)).toEqual([type]);
    const picture = await page.request.get(`/og${path}`);
    expect(picture.headers()['content-type']).toBe('image/png');
  }
});

test('private pages and check results stay out of search engines', async ({
  request,
}) => {
  for (const path of ['/login', '/register', '/forgot-password']) {
    expect(await (await request.get(path)).text(), path).toContain('noindex');
  }
  const check = await request.get('/verify/NOT-A-REAL-CODE');
  expect(await check.text()).toContain('noindex');
  for (const path of ['/me', '/dashboard']) {
    const answer = await request.get(path, { maxRedirects: 0 });
    expect(answer.headers()['x-robots-tag'], path).toContain('noindex');
  }
});

test('an unknown address answers 404 with a way back', async ({ page }) => {
  for (const path of ['/nothing-here', '/events/no-such-event']) {
    const answer = await page.goto(path);
    expect(answer!.status(), path).toBe(404);
    await expect(
      page.getByRole('heading', { name: 'We can’t find this page' }),
    ).toBeVisible();
  }
  expect((await page.request.get('/og/members/nobody')).status()).toBe(404);
});
