import AxeBuilder from '@axe-core/playwright';
import { expect, type Page } from '@playwright/test';

export const ADMIN = [
  process.env.E2E_ADMIN_EMAIL,
  process.env.E2E_ADMIN_PASSWORD,
] as const;
const WCAG = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'];

/** Nothing sticks out sideways, and axe finds nothing. */
export async function expectSound(page: Page): Promise<void> {
  await expect
    .poll(() =>
      page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    )
    .toBe(true);
  // Halfway through an entrance the colours are not the real ones yet.
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          document.getAnimations().filter(
            ({ playState, effect, timeline }) =>
              // Not what follows the scroll position: that never ends.
              timeline === document.timeline &&
              playState === 'running' &&
              effect?.getComputedTiming().iterations !== Infinity,
          ).length,
      ),
    )
    .toBe(0);
  const results = await new AxeBuilder({ page }).withTags(WCAG).analyze();
  expect(results.violations).toEqual([]);
}

export async function signIn(page: Page, next: string): Promise<void> {
  await page.goto(`/login?next=${next}`);
  await page.getByLabel('Email').fill(ADMIN[0]!);
  await page.getByLabel('Password').fill(ADMIN[1]!);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).toHaveURL(next, { timeout: 30_000 });
}

/** From the reviewers' queue to the website. The panel stays open. */
export async function approve(page: Page, title: string): Promise<void> {
  await openInQueue(page, title);
  await page.getByRole('button', { name: 'Start review' }).click();
  await page.getByRole('button', { name: 'Approve' }).click();
  await page.getByRole('button', { name: 'Approve and publish' }).click();
  await expect(
    page.getByRole('button', { name: 'Take off the website' }),
  ).toBeVisible();
}

export async function openInQueue(page: Page, title: string): Promise<void> {
  await page.goto('/dashboard/submissions');
  await page.getByLabel('Title or author').fill(title);
  await page.getByRole('button', { name: title }).click();
  await expect(page.getByRole('dialog', { name: title })).toBeVisible();
}

export async function takeOff(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Take off the website' }).click();
  await page
    .getByRole('alertdialog')
    .getByRole('button', { name: 'Take off the website' })
    .click();
  await expect(
    page.getByRole('button', { name: 'Publish again' }),
  ).toBeVisible();
}
