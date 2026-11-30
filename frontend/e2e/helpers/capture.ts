import path from 'node:path';
import type { Page } from '@playwright/test';

/** The standard screenshot matrix (plan §7.0). */
export const VIEWPORTS = [
  { width: 375, height: 812 },
  { width: 768, height: 1024 },
  { width: 1280, height: 800 },
] as const;

const REPO_ROOT = path.resolve(__dirname, '../../..');

/**
 * Captures the page at every viewport of the matrix into
 * `docs/verification/phase-NN/<name>-<state>-<width>x<height>.png`.
 *
 * Nothing is written unless asked: set CAPTURE_PHASE=NN for the final set, or CAPTURE_SCRATCH=1 for
 * the git-ignored `.scratch` folder used between loop iterations.
 */
export async function captureMatrix(
  page: Page,
  { name, state }: { name: string; state: string },
): Promise<string[]> {
  const phase = process.env.CAPTURE_PHASE;
  if (!phase && !process.env.CAPTURE_SCRATCH) return [];

  const dir = path.join(
    REPO_ROOT,
    'docs',
    'verification',
    process.env.CAPTURE_SCRATCH ? '.scratch' : `phase-${phase}`,
  );
  const files: string[] = [];
  for (const { width, height } of VIEWPORTS) {
    await page.setViewportSize({ width, height });
    const file = path.join(dir, `${name}-${state}-${width}x${height}.png`);
    await page.screenshot({ path: file });
    files.push(file);
  }
  return files;
}
