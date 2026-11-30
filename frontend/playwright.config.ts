import { defineConfig } from '@playwright/test';

// Playwright does not read .env.local itself; the server-side API client needs API_BASE_URL.
try {
  process.loadEnvFile('.env.local');
} catch {
  // no .env.local
}

export default defineConfig({
  testDir: 'e2e',
  reporter: 'list',
  use: {
    baseURL: 'http://localhost:3000',
    // Set PLAYWRIGHT_CHANNEL=msedge (or chrome) to use an installed browser instead of downloading
    // Playwright's Chromium.
    channel: process.env.PLAYWRIGHT_CHANNEL,
  },
  // A production build, so screenshots carry no dev-mode overlay.
  webServer: {
    command: 'npm run build && npm run start',
    url: 'http://localhost:3000',
    reuseExistingServer: true,
    timeout: 240_000,
  },
});
