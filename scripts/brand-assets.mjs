// Generates the brand assets for both apps from one source: favicon (SVG, ICO, PNG), Apple touch icon and the
// Open Graph / X card preview images. Rendered with Playwright + the self-hosted fonts, so it is reproducible.
//   node scripts/brand-assets.mjs
import { chromium } from 'playwright';
import { readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const font = (pkg, file) => 'data:font/woff2;base64,' + readFileSync(join(root, 'node_modules/@fontsource-variable', pkg, 'files', file)).toString('base64');
const display = font('bricolage-grotesque', 'bricolage-grotesque-latin-wght-normal.woff2');
const sans = font('instrument-sans', 'instrument-sans-latin-wght-normal.woff2');
const mono = font('jetbrains-mono', 'jetbrains-mono-latin-wght-normal.woff2');

// The mark: two stacked bars (the live site and its dashed second copy) joined by a link, mint on the void background.
const MARK = (stroke = '#7fd6ce', w = 2.2) =>
  `<g fill="none" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="7" rx="2"/><rect x="3" y="14" width="18" height="7" rx="2" stroke-dasharray="3 2.6"/><path d="M12 10v4"/></g>`;
const ICON_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="7" fill="#05080c"/><g transform="translate(4 4)">${MARK()}</g></svg>`;

const css = `@font-face{font-family:D;src:url(${display}) format('woff2');font-weight:200 800}@font-face{font-family:S;src:url(${sans}) format('woff2');font-weight:400 700}@font-face{font-family:M;src:url(${mono}) format('woff2');font-weight:100 800}*{margin:0;box-sizing:border-box}`;

function ogHtml({ kicker, title, accent, sub }) {
  return `<!doctype html><html><head><style>${css}
  body{width:1200px;height:630px;background:#05080c;color:#f1f5f4;font-family:S;position:relative;overflow:hidden}
  .grid{position:absolute;inset:0;background-image:linear-gradient(to right,#1b2733 1px,transparent 1px),linear-gradient(to bottom,#1b2733 1px,transparent 1px);background-size:72px 72px;-webkit-mask-image:radial-gradient(ellipse 70% 70% at 75% 20%,#000 25%,transparent 75%)}
  .glow{position:absolute;right:-180px;top:-220px;width:720px;height:720px;border-radius:50%;background:rgba(127,214,206,.13);filter:blur(120px)}
  .wrap{position:absolute;inset:0;padding:72px 80px;display:flex;flex-direction:column}
  .brand{display:flex;align-items:center;gap:14px;font-family:D;font-weight:650;font-size:34px;letter-spacing:-.02em}
  .kicker{margin-top:56px;font-family:M;font-size:20px;letter-spacing:.22em;text-transform:uppercase;color:#7fd6ce}
  h1{margin-top:22px;font-family:D;font-weight:650;font-size:76px;line-height:.98;letter-spacing:-.045em;max-width:1000px}
  h1 span{color:#7fd6ce}
  .sub{margin-top:auto;font-size:26px;color:#b4c2cb;max-width:960px;line-height:1.35}
  </style></head><body><div class="grid"></div><div class="glow"></div><div class="wrap">
  <div class="brand"><svg width="44" height="44" viewBox="0 0 24 24">${MARK('#7fd6ce', 2)}</svg>Fallback</div>
  <div class="kicker">${kicker}</div><h1>${title}<br/><span>${accent}</span></h1><div class="sub">${sub}</div></div></body></html>`;
}

const browser = await chromium.launch({ channel: process.env.PW_CHANNEL || 'chrome' });
const page = await browser.newPage();
async function shot(html, w, h, file, transparent = false) {
  await page.setViewportSize({ width: w, height: h });
  await page.setContent(html, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  // transparent shots are RGBA, which ICO containers require
  const buf = await page.screenshot({ type: 'png', omitBackground: transparent });
  writeFileSync(file, buf);
  return buf;
}
const iconPage = (size) => `<!doctype html><html><body style="margin:0;background:transparent">${ICON_SVG.replace('<svg ', `<svg width="${size}" height="${size}" `)}</body></html>`;

for (const app of ['operator', 'recovery']) {
  const dir = join(root, 'apps', app, 'src', 'app');
  writeFileSync(join(dir, 'icon.svg'), ICON_SVG);
  await shot(iconPage(180), 180, 180, join(dir, 'apple-icon.png'), true);
  // favicon.ico: PNG-compressed ICO holding 16, 32 and 48 px images
  const sizes = [16, 32, 48];
  const pngs = [];
  for (const s of sizes) pngs.push(await shot(iconPage(s), s, s, join(root, '.data', `fav-${s}.png`), true));
  const header = Buffer.alloc(6 + 16 * sizes.length);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(sizes.length, 4);
  let offset = header.length;
  sizes.forEach((s, i) => {
    const e = 6 + 16 * i;
    header.writeUInt8(s, e);
    header.writeUInt8(s, e + 1);
    header.writeUInt16LE(1, e + 4);
    header.writeUInt16LE(32, e + 6);
    header.writeUInt32LE(pngs[i].length, e + 8);
    header.writeUInt32LE(offset, e + 12);
    offset += pngs[i].length;
  });
  writeFileSync(join(dir, 'favicon.ico'), Buffer.concat([header, ...pngs]));
}

const OP = join(root, 'apps', 'operator', 'src', 'app');
await shot(
  ogHtml({
    kicker: 'Release continuity on X Layer',
    title: 'A second way in to your website,',
    accent: 'verified on X Layer.',
    sub: 'Publish the release you approved through TapeOut DeWEB. Share a recovery link in advance. Visitors’ browsers check every file before showing it.',
  }),
  1200,
  630,
  join(OP, 'opengraph-image.png'),
);
writeFileSync(join(OP, 'twitter-image.png'), readFileSync(join(OP, 'opengraph-image.png')));
const REC = join(root, 'apps', 'recovery', 'src', 'app');
await shot(
  ogHtml({
    kicker: 'Fallback recovery portal',
    title: 'Open a recovery link,',
    accent: 'checked against X Layer.',
    sub: 'Your browser reads the release from X Layer through independent nodes and opens a static copy only if every file matches.',
  }),
  1200,
  630,
  join(REC, 'opengraph-image.png'),
);
writeFileSync(join(REC, 'twitter-image.png'), readFileSync(join(REC, 'opengraph-image.png')));
await browser.close();
console.log('brand assets written');
