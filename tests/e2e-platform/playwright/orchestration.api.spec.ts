import { expect, request, test } from '@playwright/test';

test('api gateway health endpoint is reachable', async () => {
  const api = await request.newContext({ baseURL: process.env.E2E_API_GATEWAY_URL ?? 'http://127.0.0.1:8080' });
  const response = await api.get('/health');
  expect([200, 204]).toContain(response.status());
  await api.dispose();
});
