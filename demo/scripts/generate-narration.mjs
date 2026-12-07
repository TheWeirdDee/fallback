// Generates per-segment narration audio with Cartesia and writes a durations manifest.
//   node demo/scripts/generate-narration.mjs
// Reads CARTESIA_API_KEY from demo/.env (gitignored). Never commits the key.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const key = readFileSync(join(root, '.env'), 'utf8').match(/CARTESIA_API_KEY=(.+)/)?.[1]?.trim();
if (!key) throw new Error('CARTESIA_API_KEY not found in demo/.env');

const VOICE = process.env.VOICE_ID ?? 'f4c33650-23a7-43bd-8199-1af16815e58a'; // Bronwen - Guidance Narrator
const MODEL = 'sonic-latest';
const segments = JSON.parse(readFileSync(join(root, 'narration', 'script.json'), 'utf8'));
const outDir = join(root, 'narration');
mkdirSync(outDir, { recursive: true });

for (const seg of segments) {
  const res = await fetch('https://api.cartesia.ai/tts/bytes', {
    method: 'POST',
    headers: { 'X-API-Key': key, 'Cartesia-Version': '2024-06-10', 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model_id: MODEL,
      voice: { mode: 'id', id: VOICE },
      transcript: seg.text,
      output_format: { container: 'wav', encoding: 'pcm_s16le', sample_rate: 44100 },
    }),
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`TTS failed for ${seg.id}: HTTP ${res.status} ${body.slice(0, 300)}`);
  }
  const buf = Buffer.from(await res.arrayBuffer());
  const file = join(outDir, `${seg.id}.wav`);
  writeFileSync(file, buf);
  console.log(`${seg.id}: ${(buf.length / 88200).toFixed(1)}s (approx, before normalising)`);
}
// Cartesia streams WAV with 0xFFFFFFFF chunk sizes; normalise + measure the real durations with ffprobe.
execFileSync(process.execPath, [join(root, 'scripts', 'normalize-narration.mjs')], { stdio: 'inherit' });
