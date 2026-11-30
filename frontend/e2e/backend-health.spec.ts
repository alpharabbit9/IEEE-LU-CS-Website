import { expect, test } from '@playwright/test';
import { apiGet } from '../src/lib/api/server-client';

// Runs in Node, like a Server Component would: the frontend reaches the backend via API_BASE_URL.
test('the server-side API client reaches GET /api/v1/health', async () => {
  const health = await apiGet<{ status: string; db: string }>('/health');

  expect(health).toMatchObject({ status: 'ok', db: 'up' });
});
