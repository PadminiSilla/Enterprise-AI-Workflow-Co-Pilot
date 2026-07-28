import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    include: ['tests/**/*.test.ts', '**/src/__tests__/**/*.test.ts'],
    reporters: [
      'default',
      ['json', { outputFile: 'tests/reports/integration-results.json' }]
    ],
    hookTimeout: 120000,
    testTimeout: 120000
  }
});
