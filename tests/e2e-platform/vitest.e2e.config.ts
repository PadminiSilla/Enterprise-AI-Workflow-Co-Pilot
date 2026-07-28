import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    include: [
      'tests/e2e-platform/suites/**/*.test.ts',
      'tests/e2e-platform/chaos/**/*.test.ts',
      'tests/e2e-platform/deployment/**/*.test.ts'
    ],
    reporters: ['default', ['json', { outputFile: 'tests/reports/e2e-platform-results.json' }]],
    hookTimeout: 180000,
    testTimeout: 180000,
    sequence: {
      concurrent: false
    }
  }
});
