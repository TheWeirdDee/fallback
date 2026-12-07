// The public front door. A person who has never heard of Fallback lands on "/" with no account, no wallet and no link,
// and has to be able to understand what this is and what to do next. These tests drive the real pages (production build,
// separate origins) and capture full-page screenshots as evidence.
import { expect, test, type Page } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { RECOVERY_ORIGIN } from './helpers/chain';
import { expectNoSeriousA11y, watchHealth } from './helpers/ui';

const OUT = join(process.cwd(), 'evidence', 'frontend');
mkdirSync(OUT, { recursive: true });
const VIEWPORTS = [320, 360, 390, 768, 1024, 1280, 1440].map((w) => ({ width: w, height: w < 768 ? 800 : 900 }));

const overflow = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

test.describe('public homepage', () => {
  test('a first-time visitor learns what Fallback is, why it matters and what to do next', async ({ page }) => {
    const problems = watchHealth(page);
    const res = await page.goto('/');
    expect(res?.status()).toBe(200);
    await expect(page).toHaveURL(/operator\.localhost:3000\/$/); // not redirected to a sign-in

    // what it is, in plain words
    await expect(page.getByRole('heading', { level: 1 })).toContainText(/a second way in to your website, verified on x\s+layer/i);
    await expect(page.getByRole('main')).toContainText(/puts the release you approved on X Layer through TapeOut DeWEB/i);

    // the story, in order (the problem statement's heading is visually rendered as an animated paragraph)
    for (const name of [
      /when a website fails, its backups often fail with it/i,
      /four steps\. once per release/i,
      /a plain answer, and a copy they can open/i,
      /what .verified. means\. exactly/i,
      /every byte lives on x layer, through tapeout/i,
      /for teams whose users can.t be left at a dead link/i,
      /open source\. paid when we run it for you/i,
      /what fallback can.t do/i,
      /what you need, and what you do/i,
    ]) {
      await expect(page.getByRole('heading', { level: 2, name })).toBeAttached();
    }
    // four named steps
    for (const step of ['Publish', 'Verify independently', 'Approve', 'Share the recovery link']) await expect(page.getByRole('heading', { name: step, exact: true })).toBeVisible();
    // audiences and use cases
    for (const who of [/web3 teams in an incident/i, /developers and release engineers/i, /agencies/i, /docs, status and marketing sites/i]) await expect(page.locator('#who')).toContainText(who);
    await expect(page.locator('#use-cases')).toContainText(/hosting account suspended/i);
    // the hackathon asks how TapeOut is used: name the exact pieces
    for (const t of [/DeWEB SiteRegistry/, /TapeOut circuits and containers/, /TapeKit kernel/, /chain 196/, /37c617e/]) await expect(page.locator('#ecosystem')).toContainText(t);
    // business model: what exists today vs planned, and no invented prices
    await expect(page.locator('#pricing')).toContainText(/available now/i);
    await expect(page.locator('#pricing')).toContainText(/planned/i);
    await expect(page.locator('#pricing')).toContainText(/prices for the planned tiers will be set after pilot interviews/i);
    expect(await page.locator('#pricing').innerText()).not.toMatch(/[$€£]\s?\d|\d+(\.\d+)?\s?(usd|usdt|okb)\b/i);
    // proves / does not prove
    await expect(page.locator('#verification')).toContainText(/a match shows/i);
    await expect(page.locator('#verification')).toContainText(/a match does not show/i);
    // limits are visible without scrolling through marketing: static only, no backends
    await expect(page.locator('#limits')).toContainText(/static/i);
    await expect(page.locator('#limits')).toContainText(/database|backend|api/i);
    // honest status, no invented proof
    await expect(page.locator('#limits')).toContainText(/pre-release/i);
    await expect(page.locator('#limits')).toContainText(/first release published to mainnet is still pending/i);
    const text = await page.locator('body').innerText();
    expect(text).not.toMatch(/\b\d[\d,.]*\+?\s*(customers|users|sites|teams|companies|downloads)\b/i);
    expect(text).not.toMatch(/\b99(\.\d+)?\s?%/);
    expect(text).not.toMatch(/trusted by|soc ?2|iso ?27001|as seen in|testimonial/i);
    expect(text).not.toMatch(/\bunaffected\b|guaranteed recovery|100% (safe|secure)/i);

    // two real product screenshots (recovery page outcome, operator dashboard) are present and actually loaded
    const imgs = page.locator('main img');
    expect(await imgs.count()).toBeGreaterThanOrEqual(2);
    for (const img of await imgs.all()) {
      await img.scrollIntoViewIfNeeded();
      await expect.poll(() => img.evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth > 0), { message: 'image failed to load', timeout: 10_000 }).toBe(true);
      expect(await img.getAttribute('alt')).toBeTruthy();
    }

    // no wallet prompt, no operator controls, and the test-environment notice is a footer note, not a banner over the marketing
    expect(await page.evaluate(() => 'ethereum' in window)).toBe(false);
    await expect(page.getByTestId('env-banner')).toHaveCount(0);
    await expect(page.getByTestId('footer-env')).toContainText(/not x layer mainnet/i);
    await expectNoSeriousA11y(page, 'homepage');
    expect(problems, problems.join('\n')).toEqual([]);
  });

  test('every header, body and footer link goes somewhere real', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    const links = await page.locator('header a[href], main a[href], footer a[href]').evaluateAll((as) => as.map((a) => ({ text: (a.textContent ?? '').trim(), href: (a as HTMLAnchorElement).href })));
    expect(links.length).toBeGreaterThan(15);
    const seen = new Set<string>();
    for (const l of links) {
      if (seen.has(l.href)) continue;
      seen.add(l.href);
      const u = new URL(l.href);
      if (u.origin !== 'http://operator.localhost:3000') {
        expect(l.href, `${l.text} should open the recovery portal`).toContain(new URL(RECOVERY_ORIGIN).origin);
        continue;
      }
      if (u.pathname === '/' && u.hash) {
        expect(await page.locator(u.hash).count(), `anchor ${u.hash} (“${l.text}”) has no target`).toBe(1);
      } else {
        const r = await page.request.get(`http://localhost:3000${u.pathname}`, { headers: { host: 'operator.localhost:3000' }, maxRedirects: 0 });
        expect(r.status(), `${l.text} → ${u.pathname}`).toBeLessThan(400);
      }
    }
    // the three public long-form pages exist with a heading and the way back to the product
    for (const [path, h] of [
      ['/how-it-works', /how fallback works/i],
      ['/disclosures', /limits and disclosures/i],
      ['/privacy', /^privacy$/i],
    ] as const) {
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1, name: h })).toBeVisible();
      await expect(page.getByRole('link', { name: /operator sign-in/i }).first()).toBeVisible();
      await expectNoSeriousA11y(page, `public-${path.slice(1)}`);
    }
  });

  test('homepage → operator sign-in, and the sign-in page leads back to the product', async ({ page }) => {
    await page.goto('/');
    await page
      .getByRole('banner')
      .getByRole('link', { name: /operator sign-in/i })
      .click();
    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByRole('heading', { level: 1, name: /operator sign-in/i })).toBeVisible();
    // the sign-in explains itself, offers no unlabeled shortcuts and (in this production build) no preview sign-in
    await expect(page.getByRole('main')).toContainText(/proves you control the operator wallet/i);
    await expect(page.getByTestId('dev-preview-box')).toHaveCount(0);
    await page.getByRole('link', { name: /back to the product page/i }).click();
    await expect(page).toHaveURL(/operator\.localhost:3000\/$/);
    // the "Get started" path ends at the sign-in too
    await page
      .locator('#get-started')
      .getByRole('link', { name: /operator sign-in|sign in/i })
      .first()
      .click();
    await expect(page).toHaveURL(/\/login$/);
  });

  test('homepage → recovery explanation, which stands on its own without any link', async ({ page, context }) => {
    await page.goto('/');
    await page.getByRole('link', { name: /see how recovery works/i }).click();
    await expect(page).toHaveURL(/#how-it-works$/);
    await expect(page.locator('#how-it-works')).toBeInViewport();
    await page
      .getByRole('main')
      .getByRole('link', { name: /read the full explanation/i })
      .click();
    await expect(page).toHaveURL(/\/how-it-works/);

    await page.goto('/');
    await page.setViewportSize({ width: 1440, height: 900 });
    await expect(page.getByRole('banner').getByRole('link', { name: /have a recovery link/i })).toHaveAttribute('href', new RegExp(RECOVERY_ORIGIN.replace(/[.]/g, '[.]')));
    // the recovery portal is a separate origin, usable with nothing: it explains itself and asks for a link
    const rp = await context.newPage();
    await rp.goto(RECOVERY_ORIGIN + '/');
    await expect(rp.getByRole('heading', { level: 1, name: /open a recovery link/i })).toBeVisible();
    await expect(rp.getByRole('main')).toContainText(/you need a link from the website.s owner/i);
    await expect(rp.getByRole('main')).toContainText(/files match/i);
    await expect(rp.getByRole('main')).toContainText(/files differ/i);
    await expect(rp.getByRole('main')).toContainText(/can[’']t confirm/i);
    await expect(rp.getByRole('main')).toContainText(/does not mean the code is free of bugs/i);
    expect(await rp.evaluate(() => document.cookie)).toBe('');
    expect(await rp.evaluate(() => 'ethereum' in window)).toBe(false);
    await expect(rp.getByRole('link', { name: /what is fallback/i })).toHaveAttribute('href', /operator\.localhost:3000/);
    await expectNoSeriousA11y(rp, 'recovery-landing-explained');
    // no operator cookie ever reaches the recovery origin
    expect((await context.cookies(RECOVERY_ORIGIN)).length).toBe(0);
  });

  test('the homepage works at every viewport: no overflow, readable type, usable navigation, full-page screenshots', async ({ page }) => {
    for (const vp of VIEWPORTS) {
      await page.setViewportSize(vp);
      await page.goto('/');
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      expect(await overflow(page), `horizontal overflow at ${vp.width}px`).toBeLessThanOrEqual(0);
      // body copy is never smaller than 16px; the smallest text anywhere in the main content is 14px
      const small = await page.evaluate(() => {
        const out: string[] = [];
        for (const el of document.querySelectorAll('main p, main li, main h1, main h2, main h3')) {
          if (el.closest('[aria-hidden="true"]')) continue; // decorative illustrations; their content is also given as text
          const own = [...el.childNodes].some((n) => n.nodeType === 3 && (n.textContent ?? '').trim().length > 0);
          if (!own) continue;
          const px = parseFloat(getComputedStyle(el).fontSize);
          if (px < 14) out.push(`${px}px: ${(el.textContent ?? '').trim().slice(0, 40)}`);
        }
        return out;
      });
      expect(small, `text under 14px at ${vp.width}px`).toEqual([]);
      if (vp.width < 1024) {
        const menu = page.locator('button[aria-controls="site-menu"]');
        await expect(menu).toBeVisible();
        await menu.click();
        await expect(menu).toHaveAttribute('aria-expanded', 'true');
        await expect(page.getByRole('navigation', { name: /product \(mobile\)/i }).getByRole('link', { name: /how it works/i })).toBeVisible();
        // under 640px sign-in lives in the menu; from 640px it is a header button
        const signIn = vp.width < 640 ? page.getByRole('navigation', { name: /product \(mobile\)/i }) : page.getByRole('banner');
        await expect(signIn.getByRole('link', { name: /operator sign-in/i })).toBeVisible();
        await page.keyboard.press('Escape');
        await expect(menu).toHaveAttribute('aria-expanded', 'false');
      } else {
        await expect(page.getByRole('navigation', { name: /^product$/i }).getByRole('link', { name: /how it works/i })).toBeVisible();
      }
      // lazy images below the fold must be loaded before a full-page capture, or the evidence shows empty frames
      for (const img of await page.locator('main img').all()) {
        await img.scrollIntoViewIfNeeded();
        await expect.poll(() => img.evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth > 0), { message: 'image failed to load', timeout: 10_000 }).toBe(true);
      }
      await page.evaluate(() => window.scrollTo(0, 0));
      // Chromium cannot capture more than 16,384px in one texture: taller pages are saved in clipped parts instead of a corrupt stitch
      const height = await page.evaluate(() => document.documentElement.scrollHeight);
      if (height <= 16_000) {
        await page.screenshot({ path: join(OUT, `home-full-${vp.width}.png`), fullPage: true });
      } else {
        const parts = Math.ceil(height / 8_000);
        for (let i = 0; i < parts; i++) {
          await page.screenshot({
            path: join(OUT, `home-full-${vp.width}-part${i + 1}of${parts}.png`),
            fullPage: true,
            clip: { x: 0, y: i * 8_000, width: vp.width, height: Math.min(8_000, height - i * 8_000) },
          });
        }
      }
      if ([320, 390, 768, 1280].includes(vp.width)) await expectNoSeriousA11y(page, `homepage-${vp.width}`);
    }
  });

  test('keyboard users reach the main content and every control shows focus', async ({ page, browserName }) => {
    // WebKit on Windows does not move focus to links with Tab (Alt+Tab is intercepted by the OS), so the skip-link
    // keyboard path cannot be exercised there. It is asserted in Chromium and Firefox, which do Tab-focus links.
    test.skip(browserName === 'webkit', 'WebKit on Windows does not Tab-focus links');
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/');
    await page.keyboard.press('Tab');
    await expect(page.getByRole('link', { name: /skip to main content/i })).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.locator('#main')).toBeFocused();
    // tab through the header: each focused element has a visible focus indicator
    await page.goto('/');
    for (let i = 0; i < 8; i++) {
      await page.keyboard.press('Tab');
      const ok = await page.evaluate(() => {
        const el = document.activeElement as HTMLElement | null;
        if (!el || el === document.body) return true;
        const cs = getComputedStyle(el);
        return cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) >= 2;
      });
      expect(ok, `focus indicator missing after ${i + 1} tabs`).toBe(true);
    }
  });

  test('the local-preview sign-in cannot exist in a production build, and the server refuses it', async ({ page }) => {
    const r = await page.request.post('http://localhost:3000/api/auth/dev-login', {
      headers: { host: 'operator.localhost:3000', origin: 'http://operator.localhost:3000', 'content-type': 'application/json' },
      data: {},
    });
    expect([403, 404]).toContain(r.status());
    expect(r.headers()['set-cookie'] ?? '').not.toMatch(/fallback/i);
    await page.goto('/login');
    await expect(page.getByTestId('dev-preview-box')).toHaveCount(0);
  });

  test('error and offline behaviour on public pages is explained, not blank', async ({ page, context }) => {
    const res = await page.goto('/this-page-does-not-exist');
    expect(res?.status()).toBe(404);
    await expect(page.getByRole('heading', { name: /that page does not exist/i })).toBeVisible();
    await expect(page.getByRole('link', { name: /fallback home|home|back/i }).first()).toBeVisible();
    await expectNoSeriousA11y(page, 'public-404');
    // already-loaded homepage keeps working for in-page navigation while offline
    await page.goto('/');
    await context.setOffline(true);
    await page.getByRole('link', { name: /see how recovery works/i }).click();
    await expect(page).toHaveURL(/#how-it-works$/);
    await expect(page.locator('#how-it-works')).toBeInViewport();
    await context.setOffline(false);
  });

  test('the three real recovery outcomes can be explored with the keyboard', async ({ page }) => {
    await page.goto('/#visitor');
    const tabs = page.getByRole('tablist', { name: /recovery page outcomes/i });
    const match = tabs.getByRole('tab', { name: /files match/i });
    await expect(match).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByRole('tabpanel')).toContainText(/every file is the one you approved/i);
    await match.focus();
    await page.keyboard.press('ArrowRight');
    const unavailable = tabs.getByRole('tab', { name: /can.t confirm/i });
    await expect(unavailable).toBeFocused();
    await expect(unavailable).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByRole('tabpanel')).toContainText(/never shown as a pass/i);
    await expect(page.locator('#visitor img')).toHaveAttribute('alt', /verification unavailable/i);
    await page.keyboard.press('End');
    await expect(tabs.getByRole('tab', { name: /bad link/i })).toHaveAttribute('aria-selected', 'true');
    await expect(page.locator('#visitor img')).toHaveAttribute('alt', /not a valid recovery link/i);
  });

  test('with motion allowed: smooth scrolling and scroll animations run, nothing stays hidden, no errors', async ({ browser }) => {
    const ctx = await browser.newContext({ reducedMotion: 'no-preference', viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    const problems = watchHealth(page);
    await page.goto('/');
    // the motion layer is on: Lenis smooth scrolling is driving the page and GSAP reported in
    await expect.poll(() => page.evaluate(() => document.documentElement.getAttribute('data-motion'))).toBe('on');
    await expect.poll(() => page.evaluate(() => document.documentElement.hasAttribute('data-motion-ready'))).toBe(true);
    await expect.poll(() => page.evaluate(() => document.documentElement.classList.contains('lenis'))).toBe(true);
    // below-the-fold content starts hidden and is revealed by scrolling
    const before = await page.evaluate(() => getComputedStyle(document.querySelector('#limits [data-reveal]')!).opacity);
    expect(Number(before)).toBeLessThan(1);
    // an in-page link glides to its section and lands it in view
    await page.getByRole('link', { name: /see how recovery works/i }).click();
    await expect(page).toHaveURL(/#how-it-works$/);
    await expect(page.locator('#how-it-works-h')).toBeInViewport({ timeout: 5000 });
    // scroll the whole page like a reader; every animated element ends fully visible
    await page.evaluate(async () => {
      for (let y = 0; y < document.documentElement.scrollHeight; y += 350) {
        window.scrollTo(0, y);
        await new Promise((r) => setTimeout(r, 50));
      }
    });
    await expect.poll(() => page.evaluate(() => [...document.querySelectorAll('[data-reveal]')].filter((el) => getComputedStyle(el).opacity !== '1').length), { timeout: 10_000 }).toBe(0);
    await expect.poll(() => page.evaluate(() => [...document.querySelectorAll('[data-split]')].filter((el) => getComputedStyle(el).visibility !== 'visible').length)).toBe(0);
    // the hero console is a decorative, aria-hidden animation that loops through fades; a scan can land mid-fade. Its resting
    // frame is scanned in every reduced-motion homepage scan, so only this motion-on scan leaves the looping element out.
    await expectNoSeriousA11y(page, 'homepage-motion-on-after-scroll', { exclude: ['[data-hero-console]'] });
    expect(problems, problems.join('\n')).toEqual([]);
    await ctx.close();
  });

  test('with reduced motion: no smooth scrolling and nothing is ever hidden', async ({ browser }) => {
    const ctx = await browser.newContext({ reducedMotion: 'reduce', viewport: { width: 390, height: 844 } });
    const page = await ctx.newPage();
    await page.goto('/');
    expect(await page.evaluate(() => document.documentElement.getAttribute('data-motion'))).toBeNull();
    expect(await page.evaluate(() => document.documentElement.classList.contains('lenis'))).toBe(false);
    expect(await page.evaluate(() => [...document.querySelectorAll('[data-reveal]')].filter((el) => getComputedStyle(el).opacity !== '1').length)).toBe(0);
    await ctx.close();
  });
});
