// Re-encodes the Cartesia WAVs (which use streaming 0xFFFFFFFF chunk sizes that break some WAV readers)
// into clean 44.1 kHz mono PCM, and writes narration/durations.json measured by ffprobe.
//   node demo/scripts/normalize-narration.mjs
import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const bin = join(root, 'node_modules', '@remotion', 'compositor-win32-x64-msvc');
const ffmpeg = join(bin, 'ffmpeg.exe');
const ffprobe = join(bin, 'ffprobe.exe');
const dir = join(root, 'narration');
const publicDir = join(root, 'public', 'narration');
mkdirSync(publicDir, { recursive: true });
const script = JSON.parse(readFileSync(join(dir, 'script.json'), 'utf8'));

const durations = {};
for (const seg of script) {
  const file = join(dir, `${seg.id}.wav`);
  const tmp = join(dir, `${seg.id}.clean.wav`);
  execFileSync(ffmpeg, ['-v', 'error', '-y', '-i', file, '-ac', '1', '-ar', '44100', '-c:a', 'pcm_s16le', '-bitexact', '-map_metadata', '-1', tmp]);
  rmSync(file);
  renameSync(tmp, file);
  const out = execFileSync(ffprobe, ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=nw=1:nk=1', file]).toString().trim();
  durations[seg.id] = Math.round(Number(out) * 1000);
  // Remotion serves staticFile() from public/, so the render needs its own copy.
  copyFileSync(file, join(publicDir, `${seg.id}.wav`));
  console.log(`${seg.id}: ${durations[seg.id]}ms`);
}
writeFileSync(join(dir, 'durations.json'), JSON.stringify(durations, null, 2));
copyFileSync(join(dir, 'durations.json'), join(publicDir, 'durations.json'));
const total = Object.values(durations).reduce((a, b) => a + b, 0);
console.log(`total narration ${(total / 1000).toFixed(1)}s`);
