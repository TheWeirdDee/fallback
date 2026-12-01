// Debug: which navigations to the deployed recovery portal complete in Chrome?
import { chromium } from 'playwright';
const REC = process.argv[2];
const browser = await chromium.launch({ channel: process.argv[3] || 'chrome' });
const page = await browser.newPage();
for (const u of [REC + '/', REC + '/r', REC + '/r#abc', REC + '/r#' + 'A'.repeat(1500)]) {
  const t = Date.now();
  try {
    const r = await page.goto(u, { waitUntil: 'commit', timeout: 20000 });
    console.log('OK', r?.status(), Date.now() - t, 'ms', u.slice(0, 70));
  } catch (e) {
    console.log('FAIL', Date.now() - t, 'ms', u.slice(0, 70), String(e.message).split('\n')[0]);
  }
}
await browser.close();
