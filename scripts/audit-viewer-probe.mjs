// Isolated renderer behavior, without RPC, wallet, or publication.
import { readFileSync, writeFileSync } from 'node:fs';
import ts from 'typescript';
import { chromium } from '@playwright/test';

const source = readFileSync(new URL('../apps/recovery/src/lib/site-render.ts', import.meta.url), 'utf8');
const js = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
const browser = await chromium.launch({ channel: 'chrome', headless: true });
try {
  const page = await browser.newPage();
  const result = await page.evaluate((compiled) => {
    const api = new Function(`const exports = {}; ${compiled}; return exports;`)();
    const enc = new TextEncoder();
    const renderer = api.createRenderer([
      { path: 'index.html', contentType: 'text/html', bytes: enc.encode('<a href="/guide/">Guide</a><img srcset="small.png 1x, large.png 2x">') },
      { path: 'guide/index.html', contentType: 'text/html', bytes: enc.encode('<h1>Guide</h1>') },
      { path: 'small.png', contentType: 'image/png', bytes: new Uint8Array([1]) },
      { path: 'large.png', contentType: 'image/png', bytes: new Uint8Array([2]) },
    ]);
    const html = renderer.render('index.html').html;
    const doc = new DOMParser().parseFromString(html, 'text/html');
    return {
      environment: 'isolated local browser rendering test; no chain operations',
      guidePageExists: renderer.has('guide/index.html'),
      directoryLinkHref: doc.querySelector('a').getAttribute('href'),
      directoryLinkNavigationTarget: doc.querySelector('a').getAttribute('data-fb-path'),
      responsiveImageSrcset: doc.querySelector('img').getAttribute('srcset'),
    };
  }, js);
  writeFileSync(new URL('../evidence/audit-viewer-probe-2026-12-01.json', import.meta.url), JSON.stringify(result, null, 2));
  console.log(JSON.stringify(result, null, 2));
} finally {
  await browser.close();
}
