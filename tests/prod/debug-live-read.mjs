// Debug helper: open the deployed recovery portal with a link for a real mainnet DeWEB site and watch what happens.
// Read-only (throwaway offchain signature, no transactions). Usage: node tests/prod/debug-live-read.mjs <recoveryOrigin>
import { chromium } from 'playwright';
import { generatePrivateKey, privateKeyToAccount } from 'viem/accounts';
import { chainConfig, readContainerState } from '../../packages/chain/src/index.ts';
import { encodeRecoveryPayload, messageFromPayload } from '../../packages/core/src/index.ts';

const REC = process.argv[2];
const cfg = chainConfig('mainnet');
const t0 = Date.now();
const st = await readContainerState(cfg, '2.2.0.tape');
console.log(`container state read in ${Date.now() - t0} ms`, st.container);
const acct = privateKeyToAccount(generatePrivateKey());
const p = {
  v: 1,
  env: 'mainnet',
  chainId: 196,
  registry: cfg.registry,
  container: st.container,
  circuits: st.circuits,
  tokenId: st.name.split('.')[0],
  name: st.name,
  releaseId: 'rel_' + '0'.repeat(24),
  manifestDigest: 'sha256:' + '0'.repeat(64),
  version: 'smoke-test',
  publisher: 'Production smoke test (not a real release)',
  approver: acct.address,
  nonce: '0'.repeat(32),
  issuedAt: new Date().toISOString(),
  signature: '0x' + '0'.repeat(130),
};
p.signature = await acct.signMessage({ message: messageFromPayload(p) });
const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage();
page.on('console', (m) => console.log('[console]', m.type(), m.text().slice(0, 200)));
page.on('pageerror', (e) => console.log('[pageerror]', e.message.slice(0, 200)));
let rpc = 0;
page.on('request', (r) => {
  if (/xlayer/.test(r.url())) rpc++;
});
page.on('requestfailed', (r) => console.log('[failed]', r.url().slice(0, 100), r.failure()?.errorText));
page.on('response', async (r) => {
  if (/xlayer/.test(r.url())) {
    let b = '';
    try {
      b = (await r.text()).slice(0, 160);
    } catch {}
    console.log('[rpc]', r.status(), r.url(), r.request().postData()?.slice(0, 90), '=>', b);
  }
});
await page.goto(`${REC}/r#${encodeRecoveryPayload(p)}`, { waitUntil: 'domcontentloaded', timeout: 90000 });
for (let i = 0; i < 40; i++) {
  await page.waitForTimeout(3000);
  const s = await page.evaluate(() => ({
    ready: document.readyState,
    status: document.querySelector('[data-testid=result]')?.getAttribute('data-status') ?? null,
    h1: document.querySelector('h1')?.textContent,
  }));
  console.log(`${((Date.now() - t0) / 1000).toFixed(0)}s`, JSON.stringify(s), 'rpc requests:', rpc);
  if (s.status && s.status !== 'checking') break;
}
const det = page.getByText(/technical details and evidence/i);
if (await det.count()) {
  await det.click();
  console.log('[details]', (await page.locator('dl').first().innerText()).slice(0, 1500));
}
await page.screenshot({ path: 'evidence/frontend/prod/recovery-live-mainnet-read.png', fullPage: true });
await browser.close();
