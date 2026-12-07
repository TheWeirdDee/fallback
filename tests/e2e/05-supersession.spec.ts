import { expect, test } from '@playwright/test';
import { acquireCircuit, resetProxies } from './helpers/chain';
import { validZipV2 } from './helpers/fixtures';
import { installTestWallet } from './helpers/wallet';
import { approveViaUi, expectNoSeriousA11y, login, nodeApi, patchState, publishViaUi, readState, uploadZip, verifyViaUi } from './helpers/ui';

test('12. a new approved release supersedes the old one; history is kept and labelled', async ({ page, browser }) => {
  test.setTimeout(900_000);
  await installTestWallet(page);
  await resetProxies();
  await login(page);
  const first = readState();
  // v1.1.0 goes into its OWN container so the earlier release stays independently retrievable
  const id2 = await uploadZip(page, validZipV2(), { version: '1.1.0', commit: 'def5678' });
  // publishing into the container that holds the CURRENT approved release is refused before any plan or transaction exists:
  // it would change the files that release's recovery link checks (audit 2026-12-01, finding 2)
  const reuse = await nodeApi(page.context(), `/api/releases/${id2}/prepare`, { method: 'POST', body: { circuit: first.circuitName } });
  expect(reuse.status).toBe(409);
  expect(reuse.json.error.code).toBe('CONTAINER_IN_USE');
  expect(reuse.json.error.message).toMatch(/current approved release \(version 1\.0\.0\)/);
  const c2 = await acquireCircuit();
  await publishViaUi(page, c2.name);
  await verifyViaUi(page);

  // dialog keyboard behaviour: focus moves into the dialog, is trapped, Escape closes it and focus returns to the trigger
  const trigger = page.getByRole('button', { name: /approve release/i });
  await trigger.focus();
  await page.keyboard.press('Enter');
  const dlg = page.getByRole('alertdialog', { name: /approve version 1\.1\.0/i });
  await expect(dlg).toBeVisible();
  expect(await dlg.evaluate((d) => d.contains(document.activeElement))).toBe(true);
  for (let i = 0; i < 6; i++) {
    await page.keyboard.press('Tab');
    expect(await dlg.evaluate((d) => d.contains(document.activeElement))).toBe(true);
  }
  await page.keyboard.press('Escape');
  await expect(dlg).toHaveCount(0);
  await expect(trigger).toBeFocused();
  await approveViaUi(page, '1.1.0');
  const url2 = await page.getByTestId('recovery-url').locator('code').getAttribute('data-full-value');
  patchState({ release2Id: id2, recoveryUrl2: url2! });
  expect(url2).not.toBe(first.recoveryUrl);

  // workspace: exactly one current release, the previous is Superseded, nothing was deleted
  await page.goto('/app');
  const rows = page.getByRole('row');
  await expect(rows.filter({ hasText: '1.1.0' })).toContainText('Approved (current)');
  await expect(rows.filter({ hasText: '1.0.0' }).first()).toContainText('Superseded');
  await expect(page.getByRole('region', { name: /current recovery release/i }).or(page.locator('section[aria-labelledby="current-h"]'))).toContainText('1.1.0');
  await expectNoSeriousA11y(page, 'operator-workspace-history');

  // old release page: labelled superseded, still has its record, evidence and approval intact
  await page.goto(`/app/releases/${first.releaseId}`);
  await expect(page.getByText('Superseded').first()).toBeVisible();
  await expect(page.getByText(/replaced by version 1\.1\.0/i)).toBeVisible();
  await expect(page.getByText(/this is an older release/i)).toBeVisible();
  const ev = (await nodeApi(page.context(), `/api/releases/${first.releaseId}/evidence`)).json;
  expect(ev.approval.approver).toBeTruthy();
  expect(ev.events.map((e: { type: string }) => e.type)).toEqual(expect.arrayContaining(['APPROVE', 'SUPERSEDE']));
  await expectNoSeriousA11y(page, 'operator-release-superseded');

  // approval history cannot be rewritten: no API exists to approve a superseded release
  const again = await nodeApi(page.context(), `/api/releases/${first.releaseId}/approval/challenge`, { method: 'POST', body: {} });
  expect(again.status).toBe(409);

  // the superseded release's container is protected too: its shared links must keep opening, so Fallback refuses to write there
  const id3 = await uploadZip(page, validZipV2(), { version: '1.2.0', commit: 'aa11bb2' });
  const reuseOld = await nodeApi(page.context(), `/api/releases/${id3}/prepare`, { method: 'POST', body: { circuit: first.circuitName } });
  expect(reuseOld.status).toBe(409);
  expect(reuseOld.json.error.code).toBe('CONTAINER_IN_USE');
  expect(reuseOld.json.error.message).toMatch(/earlier approved release \(version 1\.0\.0\)/);

  // both recovery links keep working for visitors (separate containers)
  for (const [u, v] of [
    [first.recoveryUrl!, 'Harbor Ledger'],
    [url2!, 'Harbor Ledger'],
  ] as const) {
    const ctx = await browser.newContext();
    const vp = await ctx.newPage();
    await vp.goto(u);
    await expect(vp.getByTestId('result')).toHaveAttribute('data-status', 'match', { timeout: 150_000 });
    await expect(vp.getByRole('heading', { level: 1 })).toContainText(v);
    await ctx.close();
  }
});
