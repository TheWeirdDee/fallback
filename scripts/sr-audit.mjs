// Screen-reader PROXY audit (not a human screen-reader session). For each page it records what assistive technology is
// given: document title, landmarks, heading outline, the accessibility tree (Playwright aria snapshot), every
// interactive control's accessible name, and the keyboard Tab order. Flags: missing title, not exactly one h1, skipped
// heading levels, unnamed controls/images, missing main landmark, focus stops with no visible name.
// Usage: node scripts/sr-audit.mjs <out.md> <url> [url...]
import { writeFileSync } from 'node:fs';
import { chromium } from 'playwright';

const [out, ...urls] = process.argv.slice(2);
const browser = await chromium.launch(process.env.PW_CHANNEL ? { channel: process.env.PW_CHANNEL } : {});
const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' });
const lines = ['# Screen-reader proxy audit', '', `Generated ${new Date().toISOString()} with Playwright Chromium. This is what a screen reader is given (accessibility tree, names, landmarks, headings, Tab order). It is **not** a human session with NVDA, Narrator or VoiceOver.`, ''];
let totalFlags = 0;

for (const url of urls) {
  const page = await ctx.newPage();
  await page.goto(url, { waitUntil: 'networkidle' });
  await page.waitForTimeout(600);
  const info = await page.evaluate(() => {
    const vis = (el) => { const s = getComputedStyle(el); const r = el.getBoundingClientRect(); return s.visibility !== 'hidden' && s.display !== 'none' && (r.width > 0 || r.height > 0); };
    const name = (el) => (el.getAttribute('aria-label') || (el.getAttribute('aria-labelledby') || '').split(/\s+/).map((id) => document.getElementById(id)?.textContent || '').join(' ') || el.textContent || el.getAttribute('title') || el.getAttribute('alt') || el.value || '').replace(/\s+/g, ' ').trim();
    const headings = [...document.querySelectorAll('h1,h2,h3,h4,h5,h6')].filter(vis).map((h) => ({ level: +h.tagName[1], text: h.textContent.replace(/\s+/g, ' ').trim() }));
    const landmarks = [...document.querySelectorAll('header,nav,main,footer,aside,[role=banner],[role=navigation],[role=main],[role=contentinfo],[role=complementary],[role=region][aria-label],[role=region][aria-labelledby],section[aria-label],section[aria-labelledby],form[aria-label]')]
      .filter(vis).map((l) => `${l.getAttribute('role') || l.tagName.toLowerCase()}${l.getAttribute('aria-label') ? ` "${l.getAttribute('aria-label')}"` : l.getAttribute('aria-labelledby') ? ` "${name(l).slice(0, 50)}"` : ''}`);
    const controls = [...document.querySelectorAll('a[href],button,input,select,textarea,[role=button],[role=link],[tabindex]:not([tabindex="-1"])')].filter(vis);
    const unnamed = controls.filter((c) => {
      if (['INPUT', 'SELECT', 'TEXTAREA'].includes(c.tagName)) return !(c.labels?.length || c.getAttribute('aria-label') || c.getAttribute('aria-labelledby'));
      return !name(c);
    }).map((c) => c.outerHTML.slice(0, 120));
    const imgs = [...document.querySelectorAll('img,svg[role=img]')].filter(vis).filter((i) => i.tagName === 'IMG' ? !i.hasAttribute('alt') : !(i.getAttribute('aria-label') || i.querySelector('title'))).map((i) => i.outerHTML.slice(0, 100));
    return { title: document.title, lang: document.documentElement.lang, headings, landmarks, unnamed, imgs, controlCount: controls.length };
  });
  const tree = await page.locator('body').ariaSnapshot();
  const tabs = [];
  for (let i = 0; i < 60; i++) {
    await page.keyboard.press('Tab');
    // the browser's computed role + accessible name for the focused element: exactly what a screen reader announces
    const onBody = await page.evaluate(() => !document.activeElement || document.activeElement === document.body);
    let f = null;
    if (!onBody) {
      const snap = (await page.locator(':focus').ariaSnapshot().catch(() => '')).split('\n')[0].replace(/^- /, '').trim();
      const m = /^([a-z]+)(?: "(.*?)")?/.exec(snap);
      f = m ? `${m[1]}: ${(m[2] ?? '').slice(0, 70) || '(NO NAME)'}` : `(unknown): ${snap.slice(0, 70) || '(NO NAME)'}`;
    }
    if (!f || tabs.includes(f) && tabs.length > 3 && f === tabs[0]) break;
    tabs.push(f);
  }
  const flags = [];
  if (!info.title) flags.push('No document title.');
  if (!info.lang) flags.push('No lang attribute on <html>.');
  const h1s = info.headings.filter((h) => h.level === 1).length;
  if (h1s !== 1) flags.push(`${h1s} h1 headings (expected exactly 1).`);
  info.headings.forEach((h, i) => { if (i && h.level > info.headings[i - 1].level + 1) flags.push(`Heading level skipped: h${info.headings[i - 1].level} → h${h.level} ("${h.text.slice(0, 50)}").`); });
  if (!info.landmarks.some((l) => l === 'main' || l.startsWith('main'))) flags.push('No main landmark.');
  info.unnamed.forEach((u) => flags.push(`Control with no accessible name: \`${u}\``));
  info.imgs.forEach((u) => flags.push(`Image without alt/label: \`${u}\``));
  tabs.filter((t) => t.endsWith('(NO NAME)')).forEach((t) => flags.push(`Focus stop with no name: ${t}`));
  totalFlags += flags.length;

  lines.push(`## ${url}`, '', `- **Title announced:** ${info.title || '(none)'}`, `- **Language:** ${info.lang || '(none)'}`, `- **Landmarks:** ${info.landmarks.join(' · ') || '(none)'}`, `- **Interactive controls:** ${info.controlCount}`, '', `**Flags (${flags.length}):** ${flags.length ? '' : 'none'}`);
  flags.forEach((f) => lines.push(`- ${f}`));
  lines.push('', '**Heading outline**', '', ...info.headings.map((h) => `${'  '.repeat(h.level - 1)}- h${h.level}: ${h.text}`), '', `**Tab order (${tabs.length} stops)**`, '', ...tabs.map((t, i) => `${i + 1}. ${t}`), '', '<details><summary>Accessibility tree (what a screen reader reads)</summary>', '', '```yaml', tree, '```', '', '</details>', '');
  console.log(`${url}  flags=${flags.length}  title="${info.title}"  tabStops=${tabs.length}`);
  await page.close();
}
lines.splice(4, 0, `**Total flags: ${totalFlags}**`, '');
writeFileSync(out, lines.join('\n'));
await browser.close();
