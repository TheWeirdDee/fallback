// Production smoke tests for a deployed Fallback. Read-only on X Layer MAINNET: no wallet, no transaction, no funds.
// The "live chain read" test signs an approval with a THROWAWAY key generated in the test (an offchain message signature,
// never a transaction) for a real third-party DeWEB site. That site is not a Fallback release, so the only correct outcome
// is an honest "cannot confirm"-type result, never a match. What it proves is that a visitor's browser, under the deployed
// CSP, really reads X Layer mainnet through the configured node operators.
import { expect, test, type Page } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { generatePrivateKey, privateKeyToAccount } from 'viem/accounts';
import { chainConfig, readContainerState } from '@fallback/chain';
import { encodeRecoveryPayload, messageFromPayload, type RecoveryPayload } from '@fallback/core';

const OP = (process.env.PROD_OPERATOR_URL ?? '').replace(/\/+$/, '');
const REC = (process.env.PROD_RECOVERY_URL ?? '').replace(/\/+$/, '');
const OUT = join(process.cwd(), 'evidence', 'frontend', 'prod');
test.skip(!OP || !REC, 'set PROD_OPERATOR_URL and PROD_RECOVERY_URL');

function health(page: Page) {
  const problems: string[] = [];
  page.on('pageerror', (e) => problems.push('pageerror: ' + e.message));
  page.on('console', (m) => m.type() === 'error' && problems.push('console.error: ' + m.text()));
  page.on('response', (r) => r.status() >= 500 && problems.push(`HTTP ${r.status()} ${r.url()}`));
  return problems;
}

test.beforeAll(() => mkdirSync(OUT, { recursive: true }));

test('homepage: loads on mainnet config, motion runs, links to the recovery portal, no errors', async ({ page }) => {
  const problems = health(page);
  const res = await page.goto(OP + '/');
  expect(res?.status()).toBe(200);
  await expect(page.getByRole('heading', { level: 1 })).toContainText(/a second way in/i);
  await expect(page.getByTestId('footer-env')).toHaveCount(0); // production: no test-chain note
  await expect(page.locator('a[href="' + REC + '"]').first()).toBeAttached();
  // Either the motion layer reports in, or (slow network/device) the 2.5 s watchdog switches to the static page. Both are
  // valid; what must never happen is content left hidden, which the reveal check below asserts.
  await expect.poll(() => page.evaluate(() => document.documentElement.hasAttribute('data-motion-ready') || !document.documentElement.hasAttribute('data-motion'))).toBe(true);
  const mode = await page.evaluate(() => (document.documentElement.hasAttribute('data-motion-ready') ? 'animated' : 'static fallback'));
  test.info().annotations.push({ type: 'motion', description: mode });
  await page.evaluate(async () => {
    for (let y = 0; y < document.documentElement.scrollHeight; y += 400) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 60));
    }
  });
  await expect.poll(() => page.evaluate(() => [...document.querySelectorAll('[data-reveal]')].filter((el) => getComputedStyle(el).opacity !== '1').length), { timeout: 15_000 }).toBe(0);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: join(OUT, 'homepage-1440.png') });
  expect(problems, problems.join('\n')).toEqual([]);
});

test('operator: sign-in page, workspace requires a session, APIs refuse anonymous and cross-origin requests', async ({ page, request }) => {
  await page.goto(OP + '/login');
  await expect(page.getByRole('heading', { level: 1, name: /operator sign-in/i })).toBeVisible();
  await expect(page.getByTestId('dev-preview-box')).toHaveCount(0);
  await page.screenshot({ path: join(OUT, 'login-1440.png') });
  const app = await request.get(OP + '/app', { maxRedirects: 0 });
  expect(app.status()).toBe(307);
  expect(app.headers()['location']).toMatch(/\/login$/);
  const anon = await request.post(OP + '/api/releases/x/verify', { headers: { origin: OP }, data: {} });
  expect(anon.status()).toBe(401);
  const foreign = await request.post(OP + '/api/auth/login', { headers: { origin: 'https://evil.example' }, data: { nonce: 'a'.repeat(32), signature: '0x' + '00'.repeat(65) } });
  expect(foreign.status()).toBe(403);
  expect((await foreign.json()).error.code).toBe('BAD_ORIGIN');
  const dev = await request.post(OP + '/api/auth/dev-login', { headers: { origin: OP }, data: {} });
  expect([403, 404]).toContain(dev.status());
});

test('recovery portal: landing, security headers, and a LIVE read of X Layer mainnet that is honestly not a match', async ({ page, request }) => {
  const head = await request.get(REC + '/r');
  expect(head.status()).toBe(200);
  const h = head.headers();
  expect(h['content-security-policy']).toMatch(/connect-src 'self' https:\/\/rpc\.xlayer\.tech https:\/\/xlayer\.drpc\.org/);
  expect(h['x-frame-options']).toBe('DENY');
  expect(h['x-content-type-options']).toBe('nosniff');

  const problems = health(page);
  await page.goto(REC + '/');
  await expect(page.getByRole('heading', { level: 1, name: /open a recovery link/i })).toBeVisible();
  expect(await page.evaluate(() => document.cookie)).toBe('');

  // identity of a real, third-party DeWEB site on mainnet (read-only)
  const cfg = chainConfig('mainnet');
  const st = await readContainerState(cfg, '2.2.0.tape');
  const throwaway = privateKeyToAccount(generatePrivateKey());
  const p: RecoveryPayload = {
    v: 1,
    env: 'mainnet',
    chainId: 196,
    registry: cfg.registry,
    container: st.container,
    circuits: st.circuits,
    tokenId: st.name.split('.')[0]!,
    name: st.name,
    releaseId: 'rel_' + '0'.repeat(24),
    manifestDigest: 'sha256:' + '0'.repeat(64),
    version: 'smoke-test',
    publisher: 'Production smoke test (not a real release)',
    approver: throwaway.address,
    nonce: '0'.repeat(32),
    issuedAt: new Date().toISOString(),
    signature: '0x' + '0'.repeat(130),
  };
  p.signature = await throwaway.signMessage({ message: messageFromPayload(p) });
  await page.goto(`${REC}/r#${encodeRecoveryPayload(p)}`);
  const result = page.getByTestId('result');
  await expect(result).toHaveAttribute('data-status', /.+/, { timeout: 120_000 });
  await expect(result).not.toHaveAttribute('data-status', 'checking', { timeout: 120_000 });
  const status = await result.getAttribute('data-status');
  // must have reached the chain (not blocked by CSP or unreachable) and must NOT be a match or an openable copy
  // 2.2.0.tape is a real DeWEB site but not a Fallback release: the only correct verdict is that its manifest cannot be read.
  expect(status).toBe('manifest_unreadable');
  await expect(page.getByTestId('open-copy')).toHaveCount(0);
  await page.getByText(/technical details and evidence/i).click();
  const nodes = await page
    .locator('dd')
    .filter({ hasText: /rpc\.xlayer\.tech|xlayer\.drpc\.org/ })
    .first()
    .innerText();
  await page.screenshot({ path: join(OUT, 'recovery-live-mainnet-read.png'), fullPage: true });
  writeFileSync(
    join(process.cwd(), 'evidence', 'verification', 'prod-live-mainnet-read.json'),
    JSON.stringify(
      {
        at: new Date().toISOString(),
        recoveryOrigin: REC,
        site: st.name,
        container: st.container,
        status,
        nodes,
        note: 'read-only; throwaway offchain signature; not a Fallback release, so a non-match is the correct result',
      },
      null,
      2,
    ),
  );
  // both independent operators must have answered (not just one)
  expect(nodes).toMatch(/rpc\.xlayer\.tech \(responded\)/);
  expect(nodes).toMatch(/xlayer\.drpc\.org \(responded\)/);
  // Public RPCs throttle bursts with HTTP 429; the kernel retries with backoff and the verdict above is what matters.
  // Chrome logs each throttled request as a console error, so those are counted (annotation), not treated as failures.
  test.info().annotations.push({ type: 'rpc-429-retried', description: String(problems.filter((x) => /status of 429/.test(x)).length) });
  expect(
    problems.filter((x) => !/favicon|status of 429/.test(x)),
    problems.join('\n'),
  ).toEqual([]);
});
