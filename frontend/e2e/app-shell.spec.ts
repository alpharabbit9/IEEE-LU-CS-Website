import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { captureMatrix, VIEWPORTS } from './helpers/capture';

// Colours as the browser reports them (design.md §2.3).
const BG_PAGE_LIGHT = 'rgb(247, 234, 226)'; // #F7EAE2
const TEXT_PRIMARY_LIGHT = 'rgb(22, 19, 22)'; // #161316
const SURFACE_INVERSE = 'rgb(22, 19, 22)'; // #161316
const TEXT_INVERSE = 'rgb(247, 234, 226)'; // #F7EAE2
const BG_PAGE_DARK = 'rgb(69, 48, 39)'; // #453027

test('the shell has no WCAG 2.1 AA violations at any viewport', async ({
  page,
}) => {
  await page.goto('/');

  for (const viewport of VIEWPORTS) {
    await page.setViewportSize(viewport);
    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze();

    expect(results.violations, `${viewport.width}px wide`).toEqual([]);
  }
});

test('the design tokens reach the rendered page', async ({ page }) => {
  await page.goto('/');

  const styles = await page.evaluate(() => {
    const computed = (selector: string) =>
      getComputedStyle(document.querySelector(selector) as Element);
    return {
      lang: document.documentElement.lang,
      body: {
        background: computed('body').backgroundColor,
        color: computed('body').color,
        fontSize: computed('body').fontSize,
      },
      header: computed('header').backgroundColor,
      footer: {
        baseRow: computed('footer .inverse-surface').backgroundColor,
        color: computed('footer .inverse-surface p').color,
        fontSize: computed('footer .inverse-surface p').fontSize,
        borderTop: computed('footer').borderTopColor,
      },
    };
  });

  expect(styles.lang).toBe('en');
  expect(styles.body.background).toBe(BG_PAGE_LIGHT);
  expect(styles.body.color).toBe(TEXT_PRIMARY_LIGHT);
  expect(styles.body.fontSize).toBe('16px'); // Body
  expect(styles.header).toBe(SURFACE_INVERSE);
  // Phase 09: the footer base row carries the white-lettered logo, so it is a near-black bar too.
  expect(styles.footer.baseRow).toBe(SURFACE_INVERSE);
  expect(styles.footer.color).toBe(TEXT_INVERSE);
  expect(styles.footer.fontSize).toBe('14px'); // Small
  expect(styles.footer.borderTop).toBe('rgb(227, 210, 198)'); // border #E3D2C6
});

test('the dark values are defined and switch on data-theme="dark"', async ({
  page,
}) => {
  await page.goto('/');
  await page.evaluate(() => {
    document.documentElement.dataset.theme = 'dark';
  });

  const dark = await page.evaluate(() => ({
    background: getComputedStyle(document.body).backgroundColor,
    color: getComputedStyle(document.body).color,
  }));

  expect(dark.background).toBe(BG_PAGE_DARK);
  expect(dark.color).toBe(TEXT_INVERSE); // text-primary in dark is #F7EAE2
});

test('the type scale follows the desktop and mobile columns of design.md §3', async ({
  page,
}) => {
  await page.goto('/');

  const sizes = () =>
    page.evaluate(() => {
      const styles = [
        'display',
        'h1',
        'h2',
        'h3',
        'h4',
        'body-lg',
        'body',
        'small',
        'caption',
      ];
      return Object.fromEntries(
        styles.map((style) => {
          const probe = document.createElement('p');
          probe.style.fontSize = `var(--type-${style}-size)`;
          document.body.append(probe);
          const px = getComputedStyle(probe).fontSize;
          probe.remove();
          return [style, px];
        }),
      );
    });

  await page.setViewportSize({ width: 375, height: 812 });
  expect(await sizes()).toEqual({
    display: '36px',
    h1: '30px',
    h2: '24px',
    h3: '20px',
    h4: '18px',
    'body-lg': '16px',
    body: '16px',
    small: '14px',
    caption: '12px',
  });

  await page.setViewportSize({ width: 1280, height: 800 });
  expect(await sizes()).toEqual({
    display: '48px',
    h1: '36px',
    h2: '28px',
    h3: '22px',
    h4: '18px',
    'body-lg': '18px',
    body: '16px',
    small: '14px',
    caption: '12px',
  });
});

test('General Sans loads and the page does not shift while it does', async ({
  page,
}) => {
  await page.addInitScript(() => {
    (window as unknown as { __cls: number }).__cls = 0;
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries() as unknown as {
        hadRecentInput: boolean;
        value: number;
      }[]) {
        if (!entry.hadRecentInput)
          (window as unknown as { __cls: number }).__cls += entry.value;
      }
    }).observe({ type: 'layout-shift', buffered: true });
  });

  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(500);

  const { loaded, cls } = await page.evaluate(() => ({
    loaded: [...document.fonts]
      .filter((face) => face.status === 'loaded')
      .map((face) => face.family),
    cls: (window as unknown as { __cls: number }).__cls,
  }));

  expect(loaded.join(' ')).toMatch(/GeneralSans/i);
  expect(cls).toBeLessThan(0.01);
});

test('the header shows the logo on a near-black bar and nothing overflows', async ({
  page,
}) => {
  await page.goto('/');
  // Since Phase 09 the footer shows the logo too; this test is about the header's.
  const logo = page.getByRole('banner').getByRole('img', {
    name: 'IEEE Computer Society Leading University Student Branch Chapter — home',
  });

  await expect(logo).toBeVisible();
  expect(
    await logo.evaluate((img: HTMLImageElement) => img.naturalWidth),
  ).toBeGreaterThan(0);

  for (const viewport of VIEWPORTS) {
    await page.setViewportSize(viewport);
    const overflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth,
    );
    expect(overflow, `${viewport.width}px wide`).toBeLessThanOrEqual(0);
  }
});

test('Tab reaches the skip link first, with a visible focus ring, and it works', async ({
  page,
}) => {
  await page.goto('/');
  await page.keyboard.press('Tab');

  const skipLink = page.getByRole('link', { name: 'Skip to main content' });
  await expect(skipLink).toBeFocused();
  await expect(skipLink).toBeInViewport();

  const box = await skipLink.boundingBox();
  expect(box?.width).toBeGreaterThan(100); // revealed, not the 1px visually-hidden state

  const ring = await skipLink.evaluate((link) => {
    const style = getComputedStyle(link);
    return {
      style: style.outlineStyle,
      width: style.outlineWidth,
      offset: style.outlineOffset,
      color: style.outlineColor,
    };
  });
  // 2px solid, 2px offset (design.md §10); text-inverse because the link sits over the dark header.
  expect(ring).toEqual({
    style: 'solid',
    width: '2px',
    offset: '2px',
    color: TEXT_INVERSE,
  });

  await captureMatrix(page, { name: 'home', state: 'skip-link-focused' });

  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#main-content$/);
});

test('the focus ring rule is outside every cascade layer, so no utility can remove it', async ({
  page,
}) => {
  await page.goto('/');

  // Top-level rules are unlayered; layered rules are nested inside a CSSLayerBlockRule.
  const rule = await page.evaluate(() => {
    for (const sheet of document.styleSheets) {
      for (const candidate of sheet.cssRules) {
        if (
          candidate instanceof CSSStyleRule &&
          candidate.selectorText === ':focus-visible'
        ) {
          // The shorthand holds a var(), so the browser does not expand it into longhands.
          return {
            outline: candidate.style.getPropertyValue('outline'),
            offset: candidate.style.outlineOffset,
          };
        }
      }
    }
    return null;
  });

  expect(rule?.outline).toMatch(/^2px solid /);
  expect(rule?.offset).toBe('2px');
});

test('reduced motion collapses animation and transition durations', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');

  const durations = await page.evaluate(() => {
    const probe = document.createElement('div');
    probe.style.transition = 'opacity 1s';
    probe.style.animation = 'spin 2s infinite';
    document.body.append(probe);
    const style = getComputedStyle(probe);
    const result = {
      transition: style.transitionDuration,
      animation: style.animationDuration,
      iterations: style.animationIterationCount,
    };
    probe.remove();
    return result;
  });

  // 0.01ms is reported by the browser as 1e-05s.
  expect(parseFloat(durations.transition)).toBeLessThanOrEqual(0.00001);
  expect(parseFloat(durations.animation)).toBeLessThanOrEqual(0.00001);
  expect(durations.iterations).toBe('1');

  await captureMatrix(page, { name: 'home', state: 'reduced-motion' });
});
