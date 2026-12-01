import { expect, test } from '@playwright/test';
import { expectNoSeriousA11y, readState, watchHealth } from './helpers/ui';
import { OPERATOR_ORIGIN, RECOVERY_ORIGIN, resetProxies } from './helpers/chain';

test.beforeEach(async () => {
  await resetProxies();
});

test('9. a visitor opens the separate recovery URL with no login, wallet or account, even if the operator origin is unreachable', async ({ browser }) => {
  const url = readState().recoveryUrl!;
  expect(url).toMatch(/^http:\/\/recovery\.localhost:3100\/r#/);
  const ctx = await browser.newContext(); // clean browser: no cookies, no wallet extension, no storage
  // the "normal website"/dashboard origin is down for this visitor: the recovery page must not need it
  await ctx.route(`${OPERATOR_ORIGIN}/**`, (r) => r.abort());
  const page = await ctx.newPage();
  const problems = watchHealth(page);
  const seen: Array<{ url: string; cookie?: string }> = [];
  page.on('request', (r) => seen.push({ url: r.url(), cookie: r.headers()['cookie'] }));
  await page.goto(url);
  await expect(page.getByTestId('checking')).toBeVisible(); // honest in-progress state
  const result = page.getByTestId('result');
  await expect(result).toHaveAttribute('data-status', 'match', { timeout: 120_000 });
  await expect(result).toContainText('Files match the recorded manifest');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Harbor Ledger (demo)');
  // no allow-list is configured in this build, so the page must not claim the publisher is recognised or 'configured'
  await expect(page.getByTestId('approval-line')).toContainText('Approval signature is valid');
  await expect(page.getByTestId('approval-line')).not.toContainText(/configured publisher|recognises/i);
  await expect(page.getByTestId('approval-line')).toContainText(/cannot confirm who controls that address/i);
  await expect(page.getByText(/checked/i).first()).toBeVisible();
  await expect(page.getByText(/partial functionality/i).first()).toBeVisible();
  await expect(page.getByText(/do not prove the release itself is free of bugs/i)).toBeVisible();
  // visitor-only surface: no operator navigation, no sign-in, no wallet prompt
  await expect(page.getByRole('link', { name: /releases|settings|sign in/i })).toHaveCount(0);
  await expect(page.getByRole('button', { name: /connect|sign in|wallet/i })).toHaveCount(0);
  expect(await page.evaluate(() => typeof (window as unknown as { ethereum?: unknown }).ethereum)).toBe('undefined');
  // the recovery origin never saw a cookie and never talked to the operator origin
  expect(
    seen.filter((s) => s.cookie),
    'requests carrying cookies',
  ).toEqual([]);
  expect(
    seen.filter((s) => s.url.startsWith(OPERATOR_ORIGIN)),
    'requests to the operator origin',
  ).toEqual([]);
  await expectNoSeriousA11y(page, 'recovery-match');
  expect(
    problems.filter((p) => !p.includes(OPERATOR_ORIGIN)),
    problems.join('\n'),
  ).toEqual([]);
  await ctx.close();
});

test('the operator session cookie is never sent to the recovery origin', async ({ browser }) => {
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  // sign in on the operator origin to create a real session cookie
  const { installTestWallet } = await import('./helpers/wallet');
  await installTestWallet(page);
  const { login } = await import('./helpers/ui');
  await login(page);
  expect((await ctx.cookies(OPERATOR_ORIGIN)).some((c) => c.name === 'fb_session' && c.httpOnly && c.sameSite === 'Strict')).toBe(true);
  expect(await ctx.cookies(RECOVERY_ORIGIN)).toEqual([]);
  const seen: Array<{ url: string; cookie?: string }> = [];
  page.on('request', (r) => {
    if (r.url().startsWith(RECOVERY_ORIGIN)) seen.push({ url: r.url(), cookie: r.headers()['cookie'] });
  });
  await page.goto(readState().recoveryUrl!);
  await expect(page.getByTestId('result')).toHaveAttribute('data-status', 'match', { timeout: 120_000 });
  expect(seen.length).toBeGreaterThan(0);
  expect(seen.filter((s) => s.cookie)).toEqual([]);
  await ctx.close();
});

test('10. the recovery copy opens in an isolated sandbox and states its partial-functionality limits', async ({ browser }) => {
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  await page.goto(readState().recoveryUrl!);
  await expect(page.getByTestId('result')).toHaveAttribute('data-status', 'match', { timeout: 120_000 });
  await page.getByTestId('open-copy').click();
  await expect(page.getByTestId('viewer')).toBeVisible();
  await expect(page.getByTestId('viewer-strip')).toContainText('Recovery copy of Harbor Ledger (demo), version 1.0.0');
  await expect(page.getByTestId('viewer')).toContainText('Files match the recorded manifest');
  await expect(page.getByRole('note').filter({ hasText: 'Partial functionality' })).toContainText(/static copy/i);
  const iframe = page.getByTestId('viewer-frame');
  // sandbox WITHOUT allow-same-origin
  expect(await iframe.getAttribute('sandbox')).toBe('allow-scripts');
  expect(await iframe.getAttribute('referrerpolicy')).toBe('no-referrer');
  const frame = page.frameLocator('[data-testid=viewer-frame]');
  await expect(frame.getByRole('heading', { name: 'Harbor Ledger' })).toBeVisible();
  // verified bytes rendered with their resources: stylesheet applied, image decoded, script ran and reported the missing backend
  await expect(frame.locator('#status')).toHaveText(/unavailable in this static copy/i);
  expect(await frame.locator('main').evaluate((el) => getComputedStyle(el).maxWidth)).toBe('640px');
  expect(await frame.locator('img').evaluate((i: HTMLImageElement) => i.naturalWidth)).toBe(16);
  // untrusted content cannot reach the portal, storage, cookies or the network
  const f = page.frames().find((fr) => fr !== page.mainFrame())!;
  const probes = await f.evaluate(async () => {
    const out: Record<string, string> = {};
    try {
      void (parent as Window).document.title;
      out.parentDom = 'ACCESSIBLE';
    } catch (e) {
      out.parentDom = (e as Error).name;
    }
    try {
      void localStorage.length;
      out.localStorage = 'ACCESSIBLE';
    } catch (e) {
      out.localStorage = (e as Error).name;
    }
    try {
      out.cookie = document.cookie === '' ? 'empty-or-blocked' : 'READABLE';
    } catch (e) {
      out.cookie = (e as Error).name;
    }
    try {
      await fetch('http://operator.localhost:3000/api/auth/session', { mode: 'no-cors' });
      out.fetch = 'ALLOWED';
    } catch (e) {
      out.fetch = (e as Error).name;
    }
    out.ethereum = typeof (window as unknown as { ethereum?: unknown }).ethereum;
    out.origin = String(location.origin);
    return out;
  });
  expect(probes.parentDom).toBe('SecurityError');
  expect(probes.localStorage).toBe('SecurityError');
  expect(probes.fetch).not.toBe('ALLOWED');
  expect(probes.ethereum).toBe('undefined');
  expect(probes.origin).toBe('null'); // opaque origin
  // in-site navigation stays inside verified files
  await frame.getByRole('link', { name: /release changelog/i }).click();
  await expect(page.frameLocator('[data-testid=viewer-frame]').locator('body')).toContainText('Harbor Ledger demo changelog', { timeout: 20_000 });
  await page.getByRole('button', { name: /exit recovery copy/i }).click();
  await expect(page.getByTestId('result')).toBeVisible();
  await ctx.close();
});

test('the visitor flow works with the keyboard alone', async ({ browser }) => {
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  await page.goto(readState().recoveryUrl!);
  await expect(page.getByTestId('result')).toHaveAttribute('data-status', 'match', { timeout: 120_000 });
  await expect(page.getByRole('heading', { level: 1 })).toBeFocused(); // focus moves to the result heading for screen-reader users
  const open = page.getByTestId('open-copy');
  for (let i = 0; i < 12 && !(await open.evaluate((el) => el === document.activeElement)); i++) await page.keyboard.press('Tab');
  await expect(open).toBeFocused();
  await expect(open).toHaveCSS('outline-style', 'solid'); // visible focus indicator
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('viewer-frame')).toBeVisible();
  await ctx.close();
});

test('the landing page needs no link to explain itself and accepts a pasted link', async ({ browser }) => {
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  await page.goto(RECOVERY_ORIGIN + '/');
  await expect(page.getByRole('heading', { level: 1, name: /open a recovery link/i })).toBeVisible();
  await expectNoSeriousA11y(page, 'recovery-landing');
  await page.getByRole('textbox', { name: /recovery link/i }).fill('definitely not a link');
  await page.getByRole('button', { name: /check this link/i }).click();
  await expect(page.getByText(/does not look like a recovery link/i)).toBeVisible();
  await page.getByRole('textbox', { name: /recovery link/i }).fill(readState().recoveryUrl!);
  await page.getByRole('button', { name: /check this link/i }).click();
  await expect(page.getByTestId('result')).toHaveAttribute('data-status', 'match', { timeout: 120_000 });
  await ctx.close();
});
