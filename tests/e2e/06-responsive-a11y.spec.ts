// Every key screen at the required viewports (+320px reflow): no horizontal overflow, axe clean (serious/critical), screenshots saved as evidence.
import { expect, test, type Page } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { RECOVERY_ORIGIN, resetProxies, setProxy } from './helpers/chain';
import { installTestWallet } from './helpers/wallet';
import { expectNoSeriousA11y, login, readState } from './helpers/ui';

const VIEWPORTS = [320, 360, 390, 768, 1024, 1280, 1440].map((w) => ({ width: w, height: w < 768 ? 800 : 900 }));
const OUT = join(process.cwd(), 'evidence', 'frontend');
mkdirSync(OUT, { recursive: true });

async function shot(page: Page, name: string, w: number) {
  await expect
    .poll(() => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), { message: `horizontal overflow on ${name} at ${w}px`, timeout: 5000 })
    .toBeLessThanOrEqual(0);
  await page.screenshot({ path: join(OUT, `${name}-${w}.png`), fullPage: true });
}

test.describe.configure({ mode: 'serial' });
test.afterAll(async () => {
  await resetProxies();
});

test('operator screens at all viewports', async ({ page }) => {
  await installTestWallet(page);
  await login(page);
  const s = readState();
  const routes: Array<[string, string]> = [
    ['workspace', '/app'],
    ['new-release', '/app/releases/new'],
    ['release-superseded', `/app/releases/${s.releaseId}`],
    ['release-current', `/app/releases/${s.release2Id}`],
    ['evidence', `/app/releases/${s.release2Id}/evidence`],
    ['how-it-works', '/how-it-works'],
    ['disclosures', '/disclosures'],
    ['privacy', '/privacy'],
    ['settings', '/app/settings'],
    ['not-found', '/nope'],
  ];
  for (const vp of VIEWPORTS) {
    await page.setViewportSize(vp);
    for (const [name, path] of routes) {
      await page.goto(path);
      await expect(page.getByRole('main')).toBeVisible();
      await shot(page, `operator-${name}`, vp.width);
      if (vp.width === 320 || vp.width === 390 || vp.width === 1280) await expectNoSeriousA11y(page, `operator-${name}-${vp.width}`);
    }
  }
});

test('operator mobile navigation works with the keyboard and touch targets are large enough', async ({ page }) => {
  await installTestWallet(page);
  await login(page);
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto('/app');
  // the button's accessible name flips between "Open menu" and "Close menu", so target it by the region it controls
  const menu = page.locator('button[aria-controls="mobile-nav"]');
  await expect(menu).toHaveAccessibleName(/open menu/i);
  await expect(menu).toBeVisible();
  await menu.focus();
  await page.keyboard.press('Enter');
  await expect(menu).toHaveAttribute('aria-expanded', 'true');
  await expect(page.getByRole('navigation', { name: /primary mobile/i }).getByRole('link', { name: /settings/i })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(menu).toHaveAttribute('aria-expanded', 'false');
  // WCAG 2.5.8: interactive targets at least 24px; ours aim for 44px
  const small = await page.evaluate(
    () =>
      [...document.querySelectorAll('a[href], button, input, summary')]
        .map((el) => {
          const r = (el as HTMLElement).getBoundingClientRect();
          return {
            t: el.tagName + ':' + (el.textContent ?? '').trim().slice(0, 20),
            w: Math.round(r.width),
            h: Math.round(r.height),
            vis: r.width > 0 && r.height > 0,
            sr: (el as HTMLElement).classList.contains('sr-only'),
          };
        })
        .filter((x) => x.vis && !x.sr && (x.h < 24 || x.w < 24)), // the skip link is visually hidden until focused, then full size
  );
  expect(small, JSON.stringify(small)).toEqual([]);
});

test('operator sign-in page at all viewports (signed out)', async ({ browser }) => {
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  for (const vp of VIEWPORTS) {
    await page.setViewportSize(vp);
    await page.goto('/login');
    await shot(page, 'operator-login', vp.width);
  }
  await expectNoSeriousA11y(page, 'operator-login-320');
  await ctx.close();
});

test('recovery portal screens at all viewports: landing, verified, viewer and invalid link', async ({ browser }) => {
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  const url = readState().recoveryUrl!;
  for (const vp of VIEWPORTS) {
    await page.setViewportSize(vp);
    await page.goto(RECOVERY_ORIGIN + '/');
    await shot(page, 'recovery-landing', vp.width);
    await page.goto(url);
    await expect(page.getByTestId('result')).toHaveAttribute('data-status', 'match', { timeout: 150_000 });
    await shot(page, 'recovery-verified', vp.width);
    await page.getByTestId('open-copy').click();
    await expect(page.frameLocator('[data-testid=viewer-frame]').getByRole('heading', { name: 'Harbor Ledger' })).toBeVisible();
    await shot(page, 'recovery-viewer', vp.width);
    // the framed site itself, captured from inside the sandbox (stylesheet applied, image decoded, script ran)
    await expect(page.frameLocator('[data-testid=viewer-frame]').locator('#status')).toHaveText(/unavailable in this static copy/i);
    await page
      .frameLocator('[data-testid=viewer-frame]')
      .locator('html')
      .screenshot({ path: join(OUT, `recovery-viewer-site-${vp.width}.png`) });
    await page.goto(RECOVERY_ORIGIN + '/r#garbage!');
    await page.reload();
    await expect(page.getByTestId('result')).toHaveAttribute('data-status', 'link_invalid');
    await shot(page, 'recovery-invalid-link', vp.width);
  }
});

test('recovery failure state and verified state pass axe at 360px', async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 360, height: 800 } });
  const page = await ctx.newPage();
  const url = readState().recoveryUrl!;
  await setProxy('B', { kind: 'wrongChain', chainId: 1 });
  await page.goto(url);
  await expect(page.getByTestId('result')).toHaveAttribute('data-status', 'wrong_chain', { timeout: 150_000 });
  await shot(page, 'recovery-unavailable', 360);
  await expectNoSeriousA11y(page, 'recovery-unavailable-360');
  await resetProxies();
  await page
    .getByRole('button', { name: /check again/i })
    .first()
    .click();
  await expect(page.getByTestId('result')).toHaveAttribute('data-status', 'match', { timeout: 150_000 });
  await expectNoSeriousA11y(page, 'recovery-verified-360');
  await page.getByTestId('open-copy').click();
  await expect(page.getByTestId('viewer-frame')).toBeVisible();
  await expectNoSeriousA11y(page, 'recovery-viewer-360');
  await ctx.close();
});

test('zoom/reflow: 320px has no horizontal scroll and reduced motion is respected', async ({ browser }) => {
  const ctx = await browser.newContext({ reducedMotion: 'reduce', viewport: { width: 320, height: 640 } });
  const page = await ctx.newPage();
  await page.goto(readState().recoveryUrl!);
  await expect(page.getByTestId('result')).toHaveAttribute('data-status', 'match', { timeout: 150_000 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  expect(await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches)).toBe(true);
  const anim = await page.evaluate(() => {
    const el = document.querySelector('summary svg, button, a');
    return el ? getComputedStyle(el).transitionDuration : '0s';
  });
  // reduced motion sets durations to 0 or 1 microsecond; engines format it differently (Chromium/Firefox "1e-06s", WebKit "0.000001s")
  expect(['0s', '1e-06s', '0.000001s']).toContain(anim.split(',')[0]!.trim());
  await ctx.close();
});
