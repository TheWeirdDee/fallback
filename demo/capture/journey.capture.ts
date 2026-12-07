// Records the real operator -> visitor journey against the local FORK stack (tests/e2e/run-stack.mjs).
// One video per step, 1920x1080, with a visible cursor and click ripples injected into the page.
// Output: demo/public/walkthrough/<id>.webm + demo/src/timeline.json (durations measured on disk).
//
//   npm run build:e2e && npm run stack:e2e         (in another terminal)
//   npx playwright test --config demo/capture/playwright.capture.config.ts
import { expect, test, type Browser, type Page } from '@playwright/test';
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { acquireCircuit } from '../../tests/e2e/helpers/chain';
import { validZip } from '../../tests/e2e/helpers/fixtures';
import { installTestWallet } from '../../tests/e2e/helpers/wallet';

const ROOT = process.cwd();
const VIDEO_DIR = join(ROOT, 'demo', 'capture', 'videos');
const OUT_DIR = join(ROOT, 'demo', 'public', 'walkthrough');
const POSTER_DIR = join(ROOT, 'demo', 'capture', 'posters');
const STATE = join(ROOT, 'demo', 'capture', 'operator-state.json');
const DURATIONS = JSON.parse(readFileSync(join(ROOT, 'demo', 'narration', 'durations.json'), 'utf8')) as Record<string, number>;
const OP = 'http://operator.localhost:3000';

const PAD_MS = 700; // a breath after the last action so the final state is readable
const TIMELINE = join(ROOT, 'demo', 'src', 'timeline.json');
const timeline: Array<{ id: string; videoMs: number; poster: string }> = [];

test.setTimeout(45 * 60 * 1000);

// A page-side cursor, because a Playwright recording does not capture the OS pointer. It follows real mouse events,
// so every move below is a real input event, and clicks show a ripple.
const CURSOR = () => {
  const add = () => {
    if (document.getElementById('__fb_cursor')) return;
    if (!document.body) return;
    const el = document.createElement('div');
    el.id = '__fb_cursor';
    el.setAttribute('aria-hidden', 'true');
    el.style.cssText =
      'position:fixed;left:0;top:0;width:22px;height:22px;margin:-11px 0 0 -11px;border-radius:50%;border:2.5px solid #fff;' +
      'background:rgba(15,23,42,.45);box-shadow:0 2px 10px rgba(0,0,0,.55),0 0 0 2px rgba(0,0,0,.25);z-index:2147483647;' +
      'pointer-events:none;transform:translate(-50px,-50px);transition:transform 40ms linear';
    document.body.appendChild(el);
    window.addEventListener('mousemove', (e) => { el.style.transform = `translate(${e.clientX}px,${e.clientY}px)`; }, true);
    window.addEventListener('mousedown', (e) => {
      el.style.transform = `translate(${e.clientX}px,${e.clientY}px)`;
      const r = document.createElement('div');
      r.style.cssText =
        'position:fixed;left:0;top:0;width:24px;height:24px;margin:-12px 0 0 -12px;border-radius:50%;border:3px solid #7fd6ce;' +
        'z-index:2147483646;pointer-events:none;opacity:.95;transition:width .45s ease,height .45s ease,margin .45s ease,opacity .45s ease;';
      r.style.transform = `translate(${e.clientX}px,${e.clientY}px)`;
      document.body.appendChild(r);
      requestAnimationFrame(() => {
        r.style.width = '86px'; r.style.height = '86px'; r.style.margin = '-43px 0 0 -43px'; r.style.opacity = '0';
      });
      setTimeout(() => r.remove(), 600);
    }, true);
  };
  if (document.body) add(); else document.addEventListener('DOMContentLoaded', add, { once: true });
  add();
};

async function glide(page: Page, x: number, y: number) {
  await page.mouse.move(x, y, { steps: 24 });
  await page.waitForTimeout(320);
}

async function tap(page: Page, locator: import('@playwright/test').Locator) {
  const el = locator.first();
  await el.scrollIntoViewIfNeeded();
  const box = await el.boundingBox();
  if (!box) throw new Error('element has no box: ' + (await el.evaluate((e) => e.outerHTML.slice(0, 120))));
  await glide(page, box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
}

async function fillSlowly(page: Page, locator: import('@playwright/test').Locator, text: string) {
  await tap(page, locator);
  await locator.first().fill('');
  await page.keyboard.type(text, { delay: 45 });
  await page.waitForTimeout(250);
}

// Keeps the recorded frame alive while the narration finishes: the pointer drifts over the page and the panel
// scrolls gently, instead of a frozen screenshot held in silence.
async function dwell(page: Page, ms: number) {
  const end = Date.now() + ms;
  let up = false;
  while (Date.now() < end - 200) {
    const y = await page.evaluate(() => window.scrollY);
    if (!up && y < 60) up = true;
    if (up && y > 140) up = false;
    await page.mouse.wheel(0, up ? -26 : 26);
    await page.mouse.move(700 + Math.sin(Date.now() / 900) * 150, 520 + Math.cos(Date.now() / 1100) * 90, { steps: 6 });
    await page.waitForTimeout(Math.min(1200, Math.max(150, end - Date.now() - 300)));
  }
}

async function recordStep(
  browser: Browser,
  id: string,
  fn: (page: Page, ctx: import('@playwright/test').BrowserContext) => Promise<void>,
  opts: { wallet?: boolean; storageState?: string | null; baseURL?: string } = {},
) {
  const target = (DURATIONS[id] ?? 12000) + PAD_MS;
  const ctx = await browser.newContext({
    baseURL: opts.baseURL ?? OP,
    storageState: opts.storageState ?? undefined,
    viewport: { width: 1920, height: 1080 },
    deviceScaleFactor: 1,
    reducedMotion: 'reduce',
    recordVideo: { dir: VIDEO_DIR, size: { width: 1920, height: 1080 } },
  });
  await ctx.addInitScript(CURSOR);
  const page = await ctx.newPage();
  if (opts.wallet) await installTestWallet(page);
  const started = Date.now();
  let error: unknown = null;
  try {
    await fn(page, ctx);
  } catch (e) {
    error = e;
  }
  const elapsed = Date.now() - started;
  if (elapsed < target) await dwell(page, target - elapsed);
  else await page.waitForTimeout(600);
  mkdirSync(POSTER_DIR, { recursive: true });
  const posterRel = `walkthrough/${id}.png`;
  await page.screenshot({ path: join(ROOT, 'demo', 'public', posterRel) });
  const video = page.video();
  await ctx.close();
  if (!video) throw new Error('no recording for ' + id);
  const raw = await video.path();
  mkdirSync(OUT_DIR, { recursive: true });
  copyFileSync(raw, join(OUT_DIR, `${id}.webm`));
  const videoMs = Date.now() - started;
  timeline.push({ id, videoMs, poster: posterRel });
  writeFileSync(TIMELINE, JSON.stringify(timeline, null, 2));
  console.log(`[capture] ${id}: action ${elapsed}ms, recorded ~${videoMs}ms, target ${target}ms`);
  if (error) throw error;
}

test('record the Fallback journey', async ({ browser }) => {
  test.setTimeout(45 * 60 * 1000);
  mkdirSync(VIDEO_DIR, { recursive: true });
  mkdirSync(OUT_DIR, { recursive: true });

  let releaseId = '';
  let circuitName = '';
  let recoveryUrl = '';

  // Pre-work outside the recording: the circuit is acquired on chain before the step that checks it, so the fees
  // read is warm by the time it is on screen (a cold fork read can take a minute).
  circuitName = (await acquireCircuit()).name;

  await recordStep(browser, '01-signin', async (page, ctx) => {
    await page.goto('/login');
    await expect(page.getByRole('heading', { level: 1, name: /operator sign-in/i })).toBeVisible();
    await page.waitForTimeout(700);
    await tap(page, page.getByRole('button', { name: /connect wallet and sign in/i }));
    await expect(page).toHaveURL(/operator\.localhost:3000\/app$/, { timeout: 60_000 });
    await page.waitForTimeout(900);
    await ctx.storageState({ path: STATE });
  }, { wallet: true });

  await recordStep(browser, '02-upload', async (page) => {
    await page.goto('/app/releases/new');
    await page.waitForTimeout(700);
    await tap(page, page.getByTestId('zip-input'));
    await page.getByTestId('zip-input').setInputFiles({ name: 'harbor-demo.zip', mimeType: 'application/zip', buffer: validZip() });
    await expect(page.getByTestId('picked-summary')).toBeVisible();
    await page.waitForTimeout(500);
    await fillSlowly(page, page.getByLabel(/publisher name/i), 'Harbor Ledger (demo)');
    await fillSlowly(page, page.getByLabel(/release version/i), '1.0.0');
    await fillSlowly(page, page.getByLabel(/source commit/i), 'abc1234');
    await tap(page, page.getByRole('button', { name: /^check build/i }));
    await page.waitForURL(/\/app\/releases\/rel_[0-9a-f]+$/, { timeout: 120_000 });
    releaseId = page.url().split('/').pop()!;
    await page.waitForTimeout(900);
  }, { wallet: true, storageState: STATE });

  await recordStep(browser, '03-inventory', async (page) => {
    await page.goto(`/app/releases/${releaseId}`);
    const inv = page.locator('section[aria-labelledby="inv-h"]');
    await expect(inv).toBeVisible({ timeout: 60_000 });
    await inv.scrollIntoViewIfNeeded();
    await page.waitForTimeout(900);
    await tap(page, inv.getByText(/technical details: manifest digest/i));
    await expect(inv.getByText(/^sha256:[0-9a-f]{64}$/)).toBeVisible();
    await page.waitForTimeout(1600);
  }, { wallet: true, storageState: STATE });

  const setupOrReview = (page: Page) =>
    page.getByRole('button', { name: /sign setup in wallet/i }).or(page.getByRole('button', { name: /review publication plan/i }));

  // The circuit check is per-page state, so every step that needs the publish panel re-enters it, exactly as a
  // person returning to the release would.
  const prepareCircuit = async (page: Page) => {
    const field = page.getByLabel(/circuit to publish into/i);
    await expect(field).toBeVisible({ timeout: 120_000 });
    await field.scrollIntoViewIfNeeded();
    await fillSlowly(page, field, circuitName);
    await tap(page, page.getByRole('button', { name: /check circuit/i }));
    await expect(setupOrReview(page)).toBeVisible({ timeout: 180_000 });
  };

  await recordStep(browser, '04-circuit', async (page) => {
    await page.goto(`/app/releases/${releaseId}`);
    await prepareCircuit(page);
    await expect(page.getByText(/setup needed before publishing/i)).toBeVisible({ timeout: 180_000 });
    await page.getByText(/read live from the chain/i).scrollIntoViewIfNeeded();
    await page.waitForTimeout(1200);
  }, { wallet: true, storageState: STATE });

  await recordStep(browser, '05-setup', async (page) => {
    await page.goto(`/app/releases/${releaseId}`);
    await prepareCircuit(page);
    const setup = page.getByRole('button', { name: /sign setup in wallet/i });
    await expect(setup).toBeVisible({ timeout: 120_000 });
    await setup.scrollIntoViewIfNeeded();
    await page.waitForTimeout(700);
    await tap(page, setup);
    await expect(page.getByRole('button', { name: /review publication plan/i })).toBeVisible({ timeout: 180_000 });
    await page.waitForTimeout(900);
  }, { wallet: true, storageState: STATE });

  await recordStep(browser, '06-publish', async (page) => {
    await page.goto(`/app/releases/${releaseId}`);
    await prepareCircuit(page);
    const review = page.getByRole('button', { name: /review publication plan/i });
    await expect(review).toBeVisible({ timeout: 180_000 });
    await review.scrollIntoViewIfNeeded();
    await tap(page, review);
    const dialog = page.getByRole('alertdialog', { name: /publish this release to x layer/i });
    await expect(dialog).toBeVisible({ timeout: 240_000 });
    await page.waitForTimeout(1200);
    await tap(page, dialog.getByRole('button', { name: /start publishing/i }));
    await expect(page.getByTestId('tx-list')).toBeVisible({ timeout: 60_000 });
    await page.getByTestId('tx-list').scrollIntoViewIfNeeded();
    await expect(page.getByRole('heading', { name: /^independently verify$/i })).toBeVisible({ timeout: 900_000 });
    await page.waitForTimeout(1200);
  }, { wallet: true, storageState: STATE });

  await recordStep(browser, '07-verify', async (page) => {
    await page.goto(`/app/releases/${releaseId}`);
    const run = page.getByRole('button', { name: /run (independent )?verification/i });
    await expect(run).toBeVisible({ timeout: 120_000 });
    await run.scrollIntoViewIfNeeded();
    await page.waitForTimeout(800);
    await tap(page, run);
    await expect(page.getByText('Verified, awaiting approval').first()).toBeVisible({ timeout: 240_000 });
    const sec = page.locator('section[aria-labelledby="ver-h"]');
    await sec.getByText(/technical details: how this was checked/i).click();
    await expect(sec).toContainText(/Pinned block/);
    await page.waitForTimeout(1400);
  }, { wallet: true, storageState: STATE });

  await recordStep(browser, '08-approve', async (page) => {
    await page.goto(`/app/releases/${releaseId}`);
    const approve = page.getByRole('button', { name: /approve release/i });
    await expect(approve).toBeVisible({ timeout: 120_000 });
    await approve.scrollIntoViewIfNeeded();
    await page.waitForTimeout(700);
    await tap(page, approve);
    const dialog = page.getByRole('alertdialog', { name: /approve version 1\.0\.0/i });
    await expect(dialog).toBeVisible();
    await page.waitForTimeout(1100);
    await tap(page, dialog.getByRole('button', { name: /sign and approve/i }));
    await expect(page.getByRole('heading', { name: /share the recovery link/i })).toBeVisible({ timeout: 90_000 });
    await page.waitForTimeout(1000);
  }, { wallet: true, storageState: STATE });

  await recordStep(browser, '09-share', async (page) => {
    await page.goto(`/app/releases/${releaseId}`);
    const url = page.getByTestId('recovery-url');
    await expect(url).toBeVisible({ timeout: 60_000 });
    recoveryUrl = (await url.locator('code').getAttribute('data-full-value'))!;
    await url.scrollIntoViewIfNeeded();
    await page.waitForTimeout(1800);
  }, { wallet: true, storageState: STATE });

  await recordStep(browser, '10-visitor', async (page) => {
    await page.goto(recoveryUrl);
    await expect(page.getByTestId('checking')).toBeVisible({ timeout: 30_000 });
    const result = page.getByTestId('result');
    await expect(result).toHaveAttribute('data-status', 'match', { timeout: 240_000 });
    await page.waitForTimeout(1200);
    await tap(page, page.getByTestId('open-copy'));
    await expect(page.getByTestId('viewer')).toBeVisible();
    await expect(page.getByTestId('viewer')).toContainText(/Files match the recorded manifest/i);
    await page.waitForTimeout(1400);
    await page.getByTestId('viewer-frame').scrollIntoViewIfNeeded();
    await page.waitForTimeout(1600);
  }, { storageState: null, baseURL: undefined });

  await recordStep(browser, '11-evidence', async (page) => {
    await page.goto(`/app/releases/${releaseId}/evidence`);
    await expect(page.getByRole('heading', { level: 1, name: /release evidence/i })).toBeVisible({ timeout: 60_000 });
    await page.getByText(/exact text that was signed/i).scrollIntoViewIfNeeded();
    await page.waitForTimeout(700);
    await tap(page, page.getByText(/exact text that was signed/i));
    await page.waitForTimeout(1800);
  }, { wallet: true, storageState: STATE });

  writeFileSync(TIMELINE, JSON.stringify(timeline, null, 2));
});
