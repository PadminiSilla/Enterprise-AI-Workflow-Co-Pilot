import { defineConfig, devices } from '@playwright/test';

const baseURL = process.env.E2E_CONSOLE_URL ?? 'http://127.0.0.1:3000';

export default defineConfig({
  testDir: './playwright',
  timeout: 120000,
  expect: { timeout: 15000 },
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 2 : undefined,
  reporter: [
    ['list'],
    ['html', { outputFolder: '../../tests/reports/playwright-html', open: 'never' }],
    ['json', { outputFile: '../../tests/reports/playwright-results.json' }]
  ],
  use: {
    baseURL,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure'
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'api-contracts', testMatch: /.*\.api\.spec\.ts/ }
  ]
});
