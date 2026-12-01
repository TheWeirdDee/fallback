// Every visitor-facing failure state, produced by REAL conditions on the fork (owner tampering) or by the fault proxies
// (node disagreement, wrong chain, outage, stale/slow nodes, swapped implementation). None may offer the recovery copy.
import { expect, test, type Page } from '@playwright/test';
import { generatePrivateKey, privateKeyToAccount } from 'viem/accounts';
import { decodeRecoveryPayload, encodeRecoveryPayload, messageFromPayload, type RecoveryPayload } from '@fallback/core';
import { RECOVERY_ORIGIN, registryPut, registryRemove, resetProxies, setProxy, settle } from './helpers/chain';
import { siteFiles } from './helpers/fixtures';
import { expectNoSeriousA11y, readState } from './helpers/ui';

test.describe.configure({ mode: 'serial' });
test.afterEach(async () => {
  await resetProxies();
});

const status = (page: Page) => page.getByTestId('result');
async function openLink(page: Page, url: string) {
  await page.goto(url);
  await expect(status(page)).toBeVisible({ timeout: 150_000 });
}
const noOpen = async (page: Page) => {
  await expect(page.getByTestId('open-copy')).toHaveCount(0);
  await expect(page.getByRole('button', { name: /check again/i }).first()).toBeVisible();
};
async function payloadOf(url: string): Promise<RecoveryPayload> {
  const d = decodeRecoveryPayload(url.split('#')[1]!);
  if (!d.ok) throw new Error('bad link in state');
  return d.payload;
}
const linkFor = (p: RecoveryPayload) => `${RECOVERY_ORIGIN}/r#${encodeRecoveryPayload(p)}`;

test.describe('visitor sees the precise failure, never a green state', () => {
  test('11a. changed file on chain => File mismatch, recovery copy not offered', async ({ page }) => {
    const s = readState();
    const orig = siteFiles()['assets/app.js']!;
    const evil = new Uint8Array(orig);
    evil[10] ^= 0x01;
    try {
      await registryPut(s.container as `0x${string}`, 'assets/app.js', evil, 'text/javascript; charset=utf-8');
      await settle(4);
      await openLink(page, s.recoveryUrl!);
      await expect(status(page)).toHaveAttribute('data-status', 'different');
      await expect(status(page)).toContainText('File mismatch');
      await expect(status(page)).toContainText(/do not use this copy/i);
      await noOpen(page);
      await page.getByText('Technical details and evidence').click();
      await expect(page.getByRole('cell', { name: /hash differs|hash mismatch/i })).toBeVisible();
      await expectNoSeriousA11y(page, 'recovery-mismatch');
    } finally {
      await registryPut(s.container as `0x${string}`, 'assets/app.js', orig, 'text/javascript; charset=utf-8');
      await settle(4);
    }
  });

  test('11b. missing file => partial, cannot confirm, not opened', async ({ page }) => {
    const s = readState();
    const orig = siteFiles()['assets/styles.css']!;
    try {
      await registryRemove(s.container as `0x${string}`, 'assets/styles.css');
      await settle(4);
      await openLink(page, s.recoveryUrl!);
      await expect(status(page)).toHaveAttribute('data-status', 'partial');
      await expect(status(page)).toContainText('Cannot independently confirm');
      await expect(status(page)).toContainText(/only some files could be confirmed/i);
      await noOpen(page);
      await expectNoSeriousA11y(page, 'recovery-partial');
    } finally {
      await registryPut(s.container as `0x${string}`, 'assets/styles.css', orig, 'text/css; charset=utf-8');
      await settle(4);
    }
  });

  test('11c. chain nodes disagree => cannot independently confirm; no majority vote', async ({ page }) => {
    await setProxy('B', { kind: 'tamperBytes' });
    await openLink(page, readState().recoveryUrl!);
    await expect(status(page)).toHaveAttribute('data-status', 'rpc_disagreement');
    await expect(status(page)).toContainText('Cannot independently confirm');
    await expect(status(page)).toContainText(/nodes gave different answers/i);
    await noOpen(page);
  });

  test('11d. wrong chain from a node => verification unavailable', async ({ page }) => {
    await setProxy('B', { kind: 'wrongChain', chainId: 1 });
    await openLink(page, readState().recoveryUrl!);
    await expect(status(page)).toHaveAttribute('data-status', 'wrong_chain');
    await expect(status(page)).toContainText('Verification unavailable');
    await expect(status(page)).toContainText(/wrong chain/i);
    await noOpen(page);
  });

  test('11e. a node is down => verification unavailable with a retry; retry succeeds once it is back', async ({ page }) => {
    await setProxy('B', { kind: 'error' });
    await openLink(page, readState().recoveryUrl!);
    await expect(status(page)).toHaveAttribute('data-status', 'rpc_unavailable');
    await expect(status(page)).toContainText('Verification unavailable');
    await expectNoSeriousA11y(page, 'recovery-unavailable');
    await setProxy('B', { kind: 'pass' });
    await page
      .getByRole('button', { name: /check again/i })
      .first()
      .click();
    await expect(status(page)).toHaveAttribute('data-status', 'match', { timeout: 150_000 });
  });

  test('11f. TapeOut implementation not recognised => refused (fail closed)', async ({ page }) => {
    const swap = { kind: 'swapImplementation', to: '0x' + 'ab'.repeat(20) };
    await setProxy('A', swap);
    await setProxy('B', swap);
    await openLink(page, readState().recoveryUrl!);
    await expect(status(page)).toHaveAttribute('data-status', 'implementation_changed');
    await expect(status(page)).toContainText(/implementation is not recognised/i);
    await noOpen(page);
  });

  test('11g. slow network: the page says it is still working, then completes', async ({ page }) => {
    await setProxy('B', { kind: 'delay', ms: 2500 });
    await page.goto(readState().recoveryUrl!);
    await expect(page.getByTestId('checking')).toBeVisible();
    await expect(page.getByText(/taking longer than usual/i)).toBeVisible({ timeout: 40_000 });
    await expect(status(page)).toBeVisible({ timeout: 280_000 });
    await expect(page.getByRole('button', { name: /check again/i }).first()).toBeVisible();
  });

  test('11h. offline browser: unavailable, never a pass', async ({ page, context }) => {
    await page.goto(readState().recoveryUrl!);
    await expect(status(page)).toHaveAttribute('data-status', 'match', { timeout: 150_000 });
    await context.setOffline(true);
    await page.getByRole('button', { name: /check again/i }).click();
    await expect(status(page)).toHaveAttribute('data-status', /rpc_unavailable|inconclusive/, { timeout: 60_000 });
    await expect(page.getByTestId('open-copy')).toHaveCount(0);
    await context.setOffline(false);
  });
});

test.describe('bad, forged or mismatched links', () => {
  test('missing or garbage link data => not a valid recovery link', async ({ page }) => {
    for (const hash of ['', '#', '#!!!', '#' + 'A'.repeat(30), '#' + 'A'.repeat(5000)]) {
      await page.goto(RECOVERY_ORIGIN + '/r' + hash);
      await expect(status(page)).toHaveAttribute('data-status', 'link_invalid', { timeout: 30_000 });
      await expect(status(page)).toContainText(/not a valid recovery link/i);
      await expect(page.getByTestId('open-copy')).toHaveCount(0);
    }
  });

  test('a link edited after approval fails the signature check (approval invalid)', async ({ page }) => {
    const p = await payloadOf(readState().recoveryUrl!);
    await openLink(page, linkFor({ ...p, version: '9.9.9' }));
    await expect(status(page)).toHaveAttribute('data-status', 'approval_invalid');
    await expect(status(page)).toContainText('Publisher identity not recognized');
    // the signature failed, so nothing may be asserted about who approved it
    await expect(page.getByTestId('approval-line')).toHaveCount(0);
    await noOpen(page);
  });

  test('a link for another environment is refused', async ({ page }) => {
    const p = await payloadOf(readState().recoveryUrl!);
    await openLink(page, linkFor({ ...p, env: 'mainnet' }));
    await expect(status(page)).toHaveAttribute('data-status', 'environment_mismatch');
    // refused before the signature was checked: no approval claim of any kind (audit 2026-12-01, finding 6)
    await expect(page.getByTestId('approval-line')).toHaveCount(0);
    await noOpen(page);
  });

  test('a forged link signed by an attacker names the attacker as approver (visible, not hidden)', async ({ page }) => {
    const p = await payloadOf(readState().recoveryUrl!);
    const attacker = privateKeyToAccount(generatePrivateKey());
    const forged: RecoveryPayload = { ...p, approver: attacker.address, signature: '0x' + '00'.repeat(65) };
    forged.signature = await attacker.signMessage({ message: messageFromPayload(forged) });
    await openLink(page, linkFor(forged));
    // the files really are on chain, so they verify; the portal cannot know the approver is not the publisher, and says so
    await expect(page.getByTestId('approval-line')).toContainText(attacker.address.slice(0, 6));
    await expect(page.getByTestId('approval-line')).toContainText(/check it matches the address the publisher announced/i);
  });

  test('a link whose container is not the one on chain => identity mismatch, not opened', async ({ page }) => {
    const p = await payloadOf(readState().recoveryUrl!);
    const attacker = privateKeyToAccount(generatePrivateKey());
    const forged: RecoveryPayload = { ...p, container: '0x' + '12'.repeat(20), approver: attacker.address, signature: '0x' + '00'.repeat(65) };
    forged.signature = await attacker.signMessage({ message: messageFromPayload(forged) });
    await openLink(page, linkFor(forged));
    await expect(status(page)).toHaveAttribute('data-status', 'identity_mismatch', { timeout: 150_000 });
    await noOpen(page);
  });
});
