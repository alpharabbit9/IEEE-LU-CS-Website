import { defineConfig } from '@playwright/test';

// Playwright does not read .env.local itself; the server-side API client needs API_BASE_URL.
try {
  process.loadEnvFile('.env.local');
} catch {
  // no .env.local
}

// Another port or host, for example when 3000 is taken: PLAYWRIGHT_BASE_URL=http://localhost:3100.
// The server there must already be running.
const baseURL = process.env.PLAYWRIGHT_BASE_URL ?? 'http://localhost:3000';

export default defineConfig({
  testDir: 'e2e',
  reporter: 'list',
  use: {
    baseURL,
    // Set PLAYWRIGHT_CHANNEL=msedge (or chrome) to use an installed browser instead of downloading
    // Playwright's Chromium.
    channel: process.env.PLAYWRIGHT_CHANNEL,
  },
  // A production build, so screenshots carry no dev-mode overlay.
  webServer: {
    command: 'npm run build && npm run start',
    url: baseURL,
    reuseExistingServer: true,
    timeout: 240_000,
  },
});
