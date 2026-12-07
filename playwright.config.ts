import { defineConfig, devices } from '@playwright/test';

// E2E runs against a LOCAL FORK of X Layer (chain id 196) with a throwaway test wallet. Not mainnet. See tests/e2e/run-stack.mjs.
export default defineConfig({
  testDir: 'tests/e2e',
  testMatch: /.*\.spec\.ts/,
  fullyParallel: false,
  workers: 1,
  timeout: 300_000,
  expect: { timeout: 20_000 },
  retries: 0,
  reporter: [['list'], ['html', { outputFolder: 'playwright-report', open: 'never' }], ['json', { outputFile: 'evidence/verification/e2e-results.json' }]],
  // Reduced motion by default so axe scans and full-page captures see final states; the homepage spec has its own motion-on test.
  use: { baseURL: 'http://operator.localhost:3000', trace: 'retain-on-failure', screenshot: 'only-on-failure', video: 'off', actionTimeout: 30_000, reducedMotion: 'reduce' },
  // Chromium by default. PW_BROWSERS=firefox,webkit (or "all") adds Playwright's Firefox and WebKit engines. WebKit is the
  // engine behind Safari but is not Safari itself; label results accordingly.
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'], ...(process.env.PW_CHANNEL ? { channel: process.env.PW_CHANNEL } : {}) } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
    { name: 'webkit', use: { ...devices['Desktop Safari'] } },
  ].filter((p) => {
    const want = (process.env.PW_BROWSERS ?? 'chromium').split(',').map((s) => s.trim());
    return want.includes('all') || want.includes(p.name) || (p.name === 'chromium' && !process.env.PW_BROWSERS);
  }),
  webServer: {
    command: 'node tests/e2e/run-stack.mjs',
    url: 'http://localhost:3000/login',
    reuseExistingServer: !!process.env.E2E_REUSE_STACK,
    timeout: 360_000,
    stdout: 'pipe',
    stderr: 'pipe',
  },
});
