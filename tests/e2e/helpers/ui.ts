import { expect, type BrowserContext, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

export const STATE_FILE = join(process.cwd(), '.data', 'e2e', 'state.json');
export interface JourneyState {
  releaseId?: string;
  releaseKey?: string;
  recoveryUrl?: string;
  container?: string;
  circuitName?: string;
  release2Id?: string;
  recoveryUrl2?: string;
  container2?: string;
  version?: string;
}
export const readState = (): JourneyState => {
  try {
    return JSON.parse(readFileSync(STATE_FILE, 'utf8')) as JourneyState;
  } catch {
    return {};
  }
};
export const patchState = (p: Partial<JourneyState>) => {
  mkdirSync(join(process.cwd(), '.data', 'e2e'), { recursive: true });
  writeFileSync(STATE_FILE, JSON.stringify({ ...readState(), ...p }, null, 2));
};

export async function login(page: Page) {
  await page.goto('/login');
  await page.getByRole('button', { name: /connect wallet and sign in/i }).click();
  await expect(page).toHaveURL(/operator\.localhost:3000\/app$/);
}

export async function uploadZip(page: Page, buffer: Buffer, opts: { version: string; publisher?: string; commit?: string }) {
  await page.goto('/app/releases/new');
  await page.getByTestId('zip-input').setInputFiles({ name: 'build.zip', mimeType: 'application/zip', buffer });
  await expect(page.getByTestId('picked-summary')).toBeVisible();
  await page.getByLabel(/publisher name/i).fill(opts.publisher ?? 'Harbor Ledger (demo)');
  await page.getByLabel(/release version/i).fill(opts.version);
  if (opts.commit) await page.getByLabel(/source commit/i).fill(opts.commit);
  await page.getByRole('button', { name: /^check build/i }).click();
  await page.waitForURL(/\/app\/releases\/rel_[0-9a-f]+$/);
  return page.url().split('/').pop()!;
}

/** axe scan with WCAG 2.2 AA rule tags. Fails on any violation of serious or critical impact; reports the rest. */
export async function expectNoSeriousA11y(page: Page, label: string, opts: { exclude?: string[] } = {}) {
  let builder = new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']);
  for (const sel of opts.exclude ?? []) builder = builder.exclude(sel);
  const r = await builder.analyze();
  const serious = r.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
  const out = join(process.cwd(), 'evidence', 'accessibility');
  mkdirSync(out, { recursive: true });
  writeFileSync(
    join(out, `axe-${label.replace(/[^\w-]+/g, '_')}.json`),
    JSON.stringify(
      {
        label,
        url: page.url(),
        at: new Date().toISOString(),
        violations: r.violations.map((v) => ({ id: v.id, impact: v.impact, help: v.help, nodes: v.nodes.length })),
        passes: r.passes.length,
        incomplete: r.incomplete.length,
      },
      null,
      2,
    ),
  );
  expect(
    serious.map(
      (v) =>
        `${v.id} (${v.impact}): ${v.nodes
          .slice(0, 2)
          .map((n) => n.target.join(' '))
          .join(' | ')}`,
    ),
    `axe serious/critical violations on ${label}`,
  ).toEqual([]);
}

/** Console + network health: collects page errors and failed requests so critical journeys can assert none occurred. */
export function watchHealth(page: Page) {
  const problems: string[] = [];
  page.on('pageerror', (e) => problems.push('pageerror: ' + e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') problems.push('console.error: ' + m.text());
  });
  page.on('requestfailed', (r) => {
    const u = r.url();
    if (!/_next\/webpack-hmr|favicon/.test(u)) problems.push(`requestfailed: ${u} ${r.failure()?.errorText ?? ''}`);
  });
  page.on('response', (r) => {
    if (r.status() >= 500) problems.push(`HTTP ${r.status()}: ${r.url()}`);
  });
  return problems;
}

/** role=alert elements that belong to the page (excludes Next's route announcer, which is also role=alert). */
export const pageAlert = (page: Page, text?: RegExp | string) => {
  const l = page.locator('[role="alert"]:not(#__next-route-announcer__)');
  return text ? l.filter({ hasText: text }) : l;
};

/** Node cannot resolve *.localhost, so API calls go to localhost:3000 with the operator Origin and the session cookie from the browser context. */
export async function nodeApi(ctx: BrowserContext | null, path: string, init: { method?: string; body?: unknown; origin?: string } = {}) {
  const cookies = ctx ? await ctx.cookies('http://operator.localhost:3000') : [];
  const headers: Record<string, string> = { origin: init.origin ?? 'http://operator.localhost:3000', 'content-type': 'application/json' };
  if (cookies.length) headers.cookie = cookies.map((c) => `${c.name}=${c.value}`).join('; ');
  const r = await fetch('http://localhost:3000' + path, { method: init.method ?? 'GET', headers, body: init.body === undefined ? undefined : JSON.stringify(init.body) });
  const text = await r.text();
  let json: any = null;
  try {
    json = JSON.parse(text);
  } catch {
    /* not json */
  }
  return { status: r.status, json, text };
}

/** Drives the real publish UI for a circuit: check, sign setup if needed, review, confirm, wait for the verify step. */
export async function publishViaUi(page: Page, circuitName: string) {
  await page.getByLabel(/circuit to publish into/i).fill(circuitName);
  await page.getByRole('button', { name: /check circuit/i }).click();
  const setup = page.getByRole('button', { name: /sign setup in wallet/i });
  const review = page.getByRole('button', { name: /review publication plan/i });
  await expect(setup.or(review)).toBeVisible({ timeout: 120_000 });
  if (await setup.isVisible()) await setup.click();
  await expect(review).toBeVisible({ timeout: 120_000 });
  await review.click();
  await page
    .getByRole('alertdialog', { name: /publish this release/i })
    .getByRole('button', { name: /start publishing/i })
    .click({ timeout: 180_000 });
  await expect(page.getByRole('heading', { name: /^independently verify$/i })).toBeVisible({ timeout: 600_000 });
}

export async function verifyViaUi(page: Page) {
  await page.getByRole('button', { name: /run (independent )?verification( again)?/i }).click();
  await expect(page.getByText('Verified, awaiting approval').first()).toBeVisible({ timeout: 150_000 });
}

export async function approveViaUi(page: Page, version: string) {
  await page.getByRole('button', { name: /approve release/i }).click();
  await page
    .getByRole('alertdialog', { name: new RegExp(`approve version ${version.replaceAll('.', '[.]')}`, 'i') })
    .getByRole('button', { name: /sign and approve/i })
    .click();
  await expect(page.getByRole('heading', { name: /share the recovery link/i })).toBeVisible({ timeout: 60_000 });
}
