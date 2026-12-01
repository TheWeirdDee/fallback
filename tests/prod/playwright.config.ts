import { defineConfig, devices } from '@playwright/test';

// Smoke tests against a DEPLOYED Fallback (real X Layer mainnet reads, read-only: no transactions, no funds).
//   PROD_OPERATOR_URL=https://… PROD_RECOVERY_URL=https://… npx playwright test -c tests/prod/playwright.config.ts
export default defineConfig({
  testDir: '.',
  testMatch: /.*\.spec\.ts/,
  workers: 1,
  timeout: 180_000,
  expect: { timeout: 30_000 },
  retries: 0,
  reporter: [['list'], ['json', { outputFile: '../../evidence/verification/prod-smoke-results.json' }]],
  use: { trace: 'retain-on-failure', screenshot: 'only-on-failure', ...devices['Desktop Chrome'], ...(process.env.PW_CHANNEL ? { channel: process.env.PW_CHANNEL } : {}) },
});
