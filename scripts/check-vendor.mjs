// Verifies the vendored TapeKit kernel is byte-identical to the SHA-256 list recorded at vendoring time.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
const list = readFileSync('evidence/chain/tapekit-kernel-vendored.sha256', 'utf8').trim().split('\n');
let bad = 0;
for (const line of list) {
  const [hash, file] = line.split(/\s+\*?/);
  const actual = createHash('sha256')
    .update(readFileSync('packages/tapekit-kernel/' + file))
    .digest('hex');
  if (actual !== hash) {
    console.error('MODIFIED', file);
    bad++;
  }
}
console.log(bad ? `FAIL: ${bad} vendored file(s) differ` : `OK: ${list.length} vendored files match the recorded hashes`);
process.exit(bad ? 1 : 0);
