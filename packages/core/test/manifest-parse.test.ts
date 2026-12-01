import { describe, expect, it } from 'vitest';
import { buildManifest, manifestCanonicalBytes, parseManifestBytes, type Manifest } from '../src/manifest.ts';
import { canonicalJson } from '../src/canonical.ts';
import { validateFiles } from '../src/validate.ts';
import { text } from './helpers.ts';

async function good(): Promise<Manifest> {
  const report = await validateFiles([
    { path: 'index.html', bytes: text('<h1>x</h1>') },
    { path: 'a/b.css', bytes: text('b{}') },
  ]);
  return buildManifest({ report, chainId: 196, appVersion: '2.0.0', sourceCommit: null });
}
const enc = (v: unknown) => new TextEncoder().encode(typeof v === 'string' ? v : canonicalJson(v));

describe('parseManifestBytes (strict reader of the on-chain manifest document)', () => {
  it('round-trips the canonical manifest', async () => {
    const m = await good();
    const r = parseManifestBytes(manifestCanonicalBytes(m));
    expect(r.ok && r.manifest).toEqual(m);
  });
  it('rejects non-canonical but otherwise valid JSON (whitespace, key order)', async () => {
    const m = await good();
    expect(parseManifestBytes(enc(JSON.stringify(m, null, 2))).ok).toBe(false);
    expect(parseManifestBytes(enc(JSON.stringify({ ...m, files: m.files }))).ok).toBe(false); // insertion order differs from sorted
  });
  it('rejects wrong schema, unknown keys, bad hashes, bad sizes, unsorted or duplicate paths', async () => {
    const m = await good();
    const cases: Array<[string, unknown]> = [
      ['schema', { ...m, schema: 'other/1' }],
      ['extra key', { ...m, extra: 1 }],
      ['bad sha', { ...m, files: m.files.map((f, i) => (i ? f : { ...f, sha256: '0x12' })) }],
      ['zero size', { ...m, files: m.files.map((f, i) => (i ? f : { ...f, size: 0 })) }],
      ['unsorted', { ...m, files: [...m.files].reverse() }],
      ['duplicate', { ...m, files: [m.files[0], m.files[0]] }],
      ['entry not listed', { ...m, entryPath: 'nope.html' }],
      ['fallback not listed', { ...m, fallbackPath: 'nope.html' }],
      ['traversal path', { ...m, files: [{ ...m.files[0], path: '../x' }, m.files[1]] }],
      ['reserved path', { ...m, files: [{ ...m.files[0], path: '.fallback/x.json' }, m.files[1]] }],
      ['no files', { ...m, files: [] }],
    ];
    for (const [name, v] of cases) expect(parseManifestBytes(enc(v)).ok, name).toBe(false);
  });
  it('rejects non-UTF-8 and non-JSON bytes', () => {
    expect(parseManifestBytes(Uint8Array.from([0xff, 0xfe, 0xfd])).ok).toBe(false);
    expect(parseManifestBytes(text('not json')).ok).toBe(false);
  });
});
