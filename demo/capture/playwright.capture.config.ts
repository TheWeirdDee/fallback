import { defineConfig } from '@playwright/test';

// Records the demo walkthrough against a stack that is already running (`npm run stack:e2e`).
// Not part of the test suite: no webServer, no retries, one long test.
export default defineConfig({
  testDir: '.',
  testMatch: /journey\.capture\.ts/,
  fullyParallel: false,
  workers: 1,
  timeout: 45 * 60 * 1000,
  reporter: [['list']],
  use: {
    baseURL: 'http://operator.localhost:3000',
    // Another local app also listens on :3100 (IPv6), and `recovery.localhost` can resolve there first.
    // Pin the recovery origin to the IPv4 loopback listener that the demo stack owns.
    launchOptions: { args: ['--host-resolver-rules=MAP recovery.localhost 127.0.0.1'] },
    actionTimeout: 120_000,
    video: 'off',
    trace: 'off',
    screenshot: 'off',
  },
});
