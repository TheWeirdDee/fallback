// The Remotion overlay bar was 94% opaque, so the app's own fork banner ghosted through it.
// Rebuilds the top 46 px as an opaque bar without re-rendering the composition:
//   1. Chromium draws one 1920x46 bar per step (label + step counter).
//   2. The bars are assembled into a 176 s bar video matching scene timings (black over title/end cards).
//   3. One ffmpeg pass crops the old strip and overlays the bar video.
//   node demo/scripts/brand-top-bar.mjs demo/out/fallback-demo-final.mp4 demo/out/fallback-demo-top.mp4
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
// Two builds are needed: Remotion's ffmpeg understands the concat demuxer, Playwright's has the pad filter.
const ffmpegRemotion = join(root, 'node_modules', '@remotion', 'compositor-win32-x64-msvc', 'ffmpeg.exe');
const ffmpegMain = join(process.env.LOCALAPPDATA ?? '', 'ms-playwright', 'ffmpeg-1011', 'ffmpeg-win64.exe');
const [input, output] = process.argv.slice(2);
const durations = JSON.parse(readFileSync(join(root, 'narration', 'durations.json'), 'utf8'));
const ids = Object.keys(durations);
const PAD = 700;
const TITLE = 2500;
const END = 4500;
const dir = join(root, 'capture', 'bars');
mkdirSync(dir, { recursive: true });

const html = (inner) => `<!doctype html><body style="margin:0;background:#08080a">
  <div style="width:1920px;height:46px;box-sizing:border-box;background:#08080a;border-bottom:1px solid rgba(127,214,206,.25);
    font-family:Consolas,'Courier New',monospace;font-size:16px;letter-spacing:2.4px;display:flex;align-items:center;justify-content:space-between;padding:0 40px">
    ${inner}
  </div></body>`;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1920, height: 46 } });
const shots = [];
async function shot(name, inner) {
  await page.setContent(html(inner));
  const file = join(dir, `${name}.png`);
  await page.locator('div').screenshot({ path: file });
  return file;
}
const blank = await shot('bar-blank', '');
for (let i = 0; i < ids.length; i++) {
  const n = String(i + 1).padStart(2, '0');
  shots.push(
    await shot(
      `bar-${n}`,
      `<span style="color:#d9d9de">FALLBACK · LOCAL FORK TEST · NOT X LAYER MAINNET</span><span style="color:#7fd6ce">${n} / ${ids.length}</span>`,
    ),
  );
}
await browser.close();

// concat list: 46 px of black over the title and end cards, a bar for every scene
const list = [`file '${blank.replaceAll('\\', '/')}'`, `duration ${(TITLE / 1000).toFixed(3)}`];
ids.forEach((id, i) => {
  list.push(`file '${shots[i].replaceAll('\\', '/')}'`, `duration ${((durations[id] + PAD) / 1000).toFixed(3)}`);
});
list.push(`file '${blank.replaceAll('\\', '/')}'`, `duration ${(END / 1000).toFixed(3)}`);
list.push(`file '${blank.replaceAll('\\', '/')}'`);
const listFile = join(dir, 'bars.txt');
writeFileSync(listFile, list.join('\n'));

const barsVideo = join(dir, 'bars.mp4');
execFileSync(ffmpegRemotion, ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', listFile, '-r', '30', '-pix_fmt', 'yuv420p', barsVideo]);

execFileSync(
  ffmpegMain,
  ['-v', 'error', '-y', '-i', input, '-i', barsVideo,
    '-filter_complex', '[0:v]crop=1920:1034:0:46,pad=width=1920:height=1080:x=0:y=46:color=0x08080a[base];[base][1:v]overlay=x=0:y=0[v]',
    '-map', '[v]', '-map', '0:a', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-c:a', 'copy', output],
  { stdio: 'inherit' },
);
console.log('wrote', output);
