import { expect, test, type Page } from '@playwright/test';
import { acquireCircuit, registryPut, resetProxies, settle } from './helpers/chain';
import { invalidZip, siteFiles, validZip } from './helpers/fixtures';
import { installTestWallet, type TestWallet } from './helpers/wallet';
import { expectNoSeriousA11y, login, nodeApi, patchState, readState, uploadZip, watchHealth } from './helpers/ui';

test.describe.configure({ mode: 'serial' });

let wallet: TestWallet;
let page: Page;
let problems: string[];

test.beforeAll(async ({ browser }) => {
  const ctx = await browser.newContext();
  page = await ctx.newPage();
  problems = watchHealth(page);
  wallet = await installTestWallet(page);
  await resetProxies();
  await login(page);
});
test.afterAll(async () => {
  await page.context().close();
});

test('3. an invalid bundle is rejected with actionable reasons and nothing can be published', async () => {
  await uploadZip(page, invalidZip(), { version: '0.0.1' });
  await expect(page.getByText(/this build was rejected, so nothing was published/i)).toBeVisible();
  const inv = page.getByRole('region', { name: /build inventory/i }).or(page.locator('section[aria-labelledby="inv-h"]'));
  await expect(inv).toContainText(/Path contains "\.\.", which could escape the site root/i);
  await expect(inv).toContainText(/Prohibited file: environment file/i);
  await expect(inv).toContainText(/not supported for static recovery/i);
  await expect(inv).toContainText(/private key|256-bit key/i);
  await expect(inv).toContainText(/No usable entry point/i);
  await expect(page.locator('body')).not.toContainText('abababab'); // the matched secret is never echoed
  await expect(page.getByRole('heading', { name: /publish to x layer/i })).toHaveCount(0);
  await expect(page.getByRole('link', { name: /select a corrected build/i })).toBeVisible();
  await expectNoSeriousA11y(page, 'operator-release-rejected');
});

test('2. a valid static bundle is accepted and shows its inventory and manifest identity', async () => {
  const id = await uploadZip(page, validZip(), { version: '1.0.0', commit: 'abc1234' });
  patchState({ releaseId: id, version: '1.0.0' });
  await expect(page.getByText('Build checked').first()).toBeVisible();
  const inv = page.locator('section[aria-labelledby="inv-h"]');
  await expect(inv).toContainText('index.html');
  await expect(inv).toContainText('data/changelog.txt');
  await expect(inv).toContainText(/5 files/);
  await inv.getByText(/technical details: manifest digest/i).click();
  await expect(inv.getByText(/^sha256:[0-9a-f]{64}$/)).toBeVisible();
  await expect(inv.getByText('Operator-supplied').first()).toBeVisible();
  const current = page.getByRole('navigation', { name: /release progress/i }).locator('[aria-current="step"]');
  await expect(current).toContainText('Publish');
  await expectNoSeriousA11y(page, 'operator-release-validated');
});

test('4. setup and publication go through the wallet, pending is shown until the chain confirms', async () => {
  test.setTimeout(720_000); // ~13 transactions at 2s fork blocks, plus cold fork reads
  const circuit = await acquireCircuit();
  patchState({ circuitName: circuit.name });
  await page.getByLabel(/circuit to publish into/i).fill(circuit.name);
  await page.getByRole('button', { name: /check circuit/i }).click();
  // container is not opened/activated: the live fees are shown and nothing is spent yet
  await expect(page.getByText(/setup needed before publishing/i)).toBeVisible({ timeout: 120_000 }); // cold fork: first reads fetch remote state
  await expect(page.getByText(/total fees:/i)).toContainText('OKB');
  await expect(page.getByText(/read live from the chain/i)).toBeVisible();
  await page.getByRole('button', { name: /sign setup in wallet/i }).click();
  await expect(page.getByRole('button', { name: /review publication plan/i })).toBeVisible({ timeout: 120_000 });
  await expect(page.getByText(/setup needed before publishing/i)).toHaveCount(0);

  await page.getByRole('button', { name: /review publication plan/i }).click();
  const dialog = page.getByRole('alertdialog', { name: /publish this release to x layer/i });
  await expect(dialog).toBeVisible({ timeout: 180_000 }); // preparing the plan reads the chain; a cold fork fetches each first read remotely
  await expect(dialog).toContainText(/cannot be deleted from the chain/i);
  await expect(dialog).toContainText(/fork test environment \(not mainnet\)/i);
  await expect(dialog).toContainText(/estimate from earlier test runs, not a quote/i);
  await dialog.getByRole('button', { name: /start publishing/i }).click();

  // progress is truthful: it passes through "sent, waiting to be mined" before "Mined"
  await expect(page.getByTestId('tx-list')).toBeVisible();
  await expect(
    page
      .getByTestId('tx-list')
      .getByText(/sent, waiting to be mined/i)
      .first(),
  ).toBeVisible({ timeout: 60_000 });
  // not published until confirmed: the verify panel only appears when the server observed confirmed chain state
  await expect(page.getByRole('heading', { name: /^independently verify$/i })).toBeVisible({ timeout: 600_000 });
  expect(wallet.sentTxs.length).toBeGreaterThanOrEqual(8); // open + activate + files + manifest
  await expect(page.getByText(/published, but not yet verified/i)).toBeVisible();
});

test('5. approval is locked before independent verification', async () => {
  const id = readState().releaseId!;
  await expect(page.getByText(/approval stays locked until independent verification succeeds/i)).toBeVisible();
  await expect(page.getByRole('button', { name: /approve release/i })).toHaveCount(0);
  // the server refuses too, independent of the UI
  const r = await nodeApi(page.context(), `/api/releases/${id}/approval/challenge`, { method: 'POST', body: {} });
  expect(r.status).toBe(409);
  expect(r.json.error.code).toBe('APPROVAL_BLOCKED');
});

test('7. a hash mismatch on chain fails verification and can never be approved', async () => {
  const id = readState().releaseId!;
  const ev = (await nodeApi(page.context(), `/api/releases/${id}/evidence`)).json;
  const container = ev.identity.container as `0x${string}`;
  patchState({ container });
  const original = siteFiles()['index.html']!;
  const evil = new Uint8Array(original);
  evil[evil.length - 3] ^= 0x01; // same size, one flipped bit
  await registryPut(container, 'index.html', evil, 'text/html; charset=utf-8');
  await settle(4);
  await page.getByRole('button', { name: /run independent verification/i }).click();
  await expect(page.getByText('File mismatch').first()).toBeVisible({ timeout: 120_000 });
  await expect(page.getByText(/files on chain differ from the approved release/i)).toBeVisible();
  await expect(page.getByText('Hash differs')).toBeVisible();
  await expect(page.getByText('Verification failed').first()).toBeVisible();
  await expect(page.locator('section[aria-labelledby="ver-h"]').getByText('Files match the recorded manifest')).toHaveCount(0); // never green
  await expect(page.getByRole('button', { name: /approve release/i })).toHaveCount(0);
  await expectNoSeriousA11y(page, 'operator-verification-mismatch');

  // restore the approved bytes on chain, verify again
  await registryPut(container, 'index.html', original, 'text/html; charset=utf-8');
  await settle(4);
  await page.getByRole('button', { name: /run verification again/i }).click();
  await expect(page.getByText('Verified, awaiting approval').first()).toBeVisible({ timeout: 120_000 });
});

test('6. independent verification succeeds only after actual retrieval; then the operator explicitly approves', async () => {
  const sec = page.locator('section[aria-labelledby="ver-h"]');
  await expect(sec).toContainText('Files match the recorded manifest');
  await expect(sec).toContainText(/the upload buffer was not used/i);
  await expect(sec).toContainText('5 of 5 manifest files verified');
  await sec.getByText(/technical details: how this was checked/i).click();
  await expect(sec).toContainText(/Pinned block/);
  await expect(sec).toContainText(/Observed on chain/);
  await expect(sec).toContainText(/\(pinned, accepted\)/);
  await expect(sec).toContainText(/second read path .* agreed/i);
  await expectNoSeriousA11y(page, 'operator-verification-match');

  // explicit approval: dialog, then a wallet signature that binds the release
  await page.getByRole('button', { name: /approve release/i }).click();
  const dlg = page.getByRole('alertdialog', { name: /approve version 1\.0\.0/i });
  await expect(dlg).toBeVisible();
  await dlg.getByRole('button', { name: /sign and approve/i }).click();
  await expect(page.getByRole('heading', { name: /share the recovery link/i })).toBeVisible({ timeout: 60_000 });
  await expect(page.getByText('Approved (current)').first()).toBeVisible();
  expect(wallet.calls.filter((c) => c.method === 'personal_sign').length).toBeGreaterThanOrEqual(2); // sign-in + approval
});

test('share: a separate recovery URL is generated and distribution guidance is shown', async () => {
  const url = await page.getByTestId('recovery-url').locator('code').getAttribute('data-full-value');
  expect(url).toMatch(/^http:\/\/recovery\.localhost:3100\/r#[A-Za-z0-9_-]+$/);
  expect(new URL(url!).origin).not.toBe('http://operator.localhost:3000'); // separate origin
  patchState({ recoveryUrl: url! });
  await expect(page.getByText(/distribute this link before an incident/i)).toBeVisible();
  await page.getByText(/copy-ready status note/i).click();
  await expect(page.getByLabel(/status note text/i)).toHaveValue(/not a statement that the code is free of bugs|is not a statement/i);
  await expectNoSeriousA11y(page, 'operator-release-shared');
  expect(
    problems.filter((p) => !/Failed to load resource.*(401|409)/.test(p)),
    problems.join('\n'),
  ).toEqual([]);
});

test('evidence view separates supplied, computed and observed facts and exports JSON', async () => {
  const id = readState().releaseId!;
  await page.goto(`/app/releases/${id}/evidence`);
  await expect(page.getByRole('heading', { level: 1, name: /release evidence/i })).toBeVisible();
  await expect(page.getByText('Operator-supplied').first()).toBeVisible();
  await expect(page.getByText('Observed on chain').first()).toBeVisible();
  await expect(page.getByText('Computed here').first()).toBeVisible();
  await expect(page.getByRole('cell', { name: /confirmed/i }).first()).toBeVisible();
  await expect(page.getByText(/exact text that was signed/i)).toBeVisible();
  await page.getByText(/exact text that was signed/i).click();
  await expect(page.locator('pre')).toContainText(/does not state that the code is safe/i);
  await expect(page.getByRole('link', { name: /download json/i })).toHaveAttribute('href', `/api/releases/${id}/evidence`);
  await expectNoSeriousA11y(page, 'operator-evidence');
});
