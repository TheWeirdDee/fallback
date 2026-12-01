import { expect, test } from '@playwright/test';
import { generatePrivateKey } from 'viem/accounts';
import { installTestWallet } from './helpers/wallet';
import { expectNoSeriousA11y, login, nodeApi, pageAlert, watchHealth } from './helpers/ui';

test.describe('operator access and first use', () => {
  test('1. a fresh operator sees an honest empty state, with no fabricated data', async ({ page }) => {
    const problems = watchHealth(page);
    await installTestWallet(page);
    await page.goto('/app');
    await expect(page).toHaveURL(/\/login$/); // unauthenticated workspace -> sign-in
    await expect(page.getByRole('heading', { name: /operator sign-in/i })).toBeVisible();
    await expectNoSeriousA11y(page, 'operator-login');
    await login(page);
    await expect(page.getByRole('heading', { level: 1, name: /create your first recovery release/i })).toBeVisible();
    await expect(page.getByRole('link', { name: /create recovery release/i })).toBeVisible();
    // honest: no tables, no counters, no uptime or activity claims
    await expect(page.getByRole('table')).toHaveCount(0);
    await expect(page.locator('body')).not.toContainText(/uptime|99\.|customers|last 24|active users/i);
    await expect(page.getByTestId('env-banner')).toContainText(/not X Layer mainnet/i); // test environment is labelled
    await expectNoSeriousA11y(page, 'operator-empty-state');
    expect(problems, problems.join('\n')).toEqual([]);
  });

  test('sign-in refuses a wallet that is not the configured operator', async ({ page }) => {
    await installTestWallet(page, generatePrivateKey());
    await page.goto('/login');
    await page.getByRole('button', { name: /connect wallet and sign in/i }).click();
    await expect(pageAlert(page)).toContainText(/not the configured operator/i);
    await expect(page).toHaveURL(/\/login$/);
  });

  test('declining the signature in the wallet leaves the user signed out with a clear message', async ({ page }) => {
    const w = await installTestWallet(page);
    await page.goto('/login');
    w.rejectNext();
    await page.getByRole('button', { name: /connect wallet and sign in/i }).click();
    await expect(pageAlert(page)).toContainText(/declined the request in your wallet/i);
  });

  test('mutating API calls need a session and a same-origin request', async () => {
    const anon = await nodeApi(null, '/api/releases/rel_x/verify', { method: 'POST', body: {} });
    expect(anon.status).toBe(401);
    expect(anon.json.error.code).toBe('UNAUTHENTICATED');
    const foreign = await nodeApi(null, '/api/auth/login', { method: 'POST', origin: 'http://evil.example', body: { nonce: 'a'.repeat(32), signature: '0x' + '00'.repeat(65) } });
    expect(foreign.status).toBe(403);
    expect(foreign.json.error.code).toBe('BAD_ORIGIN');
    const noOrigin = await fetch('http://localhost:3000/api/auth/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' });
    expect(noOrigin.status).toBe(403);
  });

  test('unknown pages show a helpful 404', async ({ page }) => {
    await installTestWallet(page);
    await login(page);
    const res = await page.goto('/app/releases/rel_doesnotexist');
    expect(res?.status()).toBe(404);
    await expect(page.getByRole('heading', { name: /that page does not exist/i })).toBeVisible();
    await expectNoSeriousA11y(page, 'operator-404');
  });
});
