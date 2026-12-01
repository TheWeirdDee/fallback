import { describe, expect, it } from 'vitest';
import { zipSync } from 'fflate';
import { validateArchive, validateFiles, DEFAULT_LIMITS, type RawFile } from '../src/validate.ts';
import { readZip } from '../src/zip.ts';
import { makeZip, text, SYMLINK_ATTR } from './helpers.ts';

const f = (path: string, body: string | Uint8Array = 'x'): RawFile => ({ path, bytes: typeof body === 'string' ? text(body) : body });
const INDEX = f('index.html', '<!doctype html><title>t</title>');
const codes = (r: Awaited<ReturnType<typeof validateFiles>>) => [...r.globalIssues.map((i) => i.code), ...r.files.flatMap((x) => x.issues.map((i) => i.code))];

describe('validateFiles', () => {
  it('accepts a minimal static build and hashes every file', async () => {
    const r = await validateFiles([INDEX, f('assets/a.css', 'body{}'), f('logo.png', Uint8Array.from([137, 80, 78, 71]))]);
    expect(r.ok).toBe(true);
    expect(r.entryPath).toBe('index.html');
    expect(r.accepted.map((a) => a.path)).toEqual(['assets/a.css', 'index.html', 'logo.png']); // deterministic byte order
    expect(r.accepted.every((a) => /^0x[0-9a-f]{64}$/.test(a.sha256))).toBe(true);
  });

  it('rejects an empty file (cannot exist on chain) and accepts a binary file', async () => {
    const r = await validateFiles([INDEX, f('empty.txt', '')]);
    expect(r.ok).toBe(false);
    expect(codes(r)).toContain('FILE_EMPTY_ENTRY');
    expect((await validateFiles([INDEX, f('b.bin.png', Uint8Array.from([0, 255, 0]))])).ok).toBe(true);
  });

  it('rejects traversal, absolute and backslash paths with reasons, without publishing anything', async () => {
    const r = await validateFiles([INDEX, f('../evil.js'), f('/abs.js'), f('a\\b.js')]);
    expect(r.ok).toBe(false);
    expect(r.files.filter((x) => x.status === 'rejected')).toHaveLength(3);
    expect(codes(r)).toContain('PATH_INVALID');
  });

  it('rejects duplicates after normalisation (NFC) and case collisions', async () => {
    const dup = await validateFiles([INDEX, f('café.txt'), f('café.txt')]);
    expect(codes(dup)).toContain('PATH_DUPLICATE');
    const cc = await validateFiles([INDEX, f('Logo.png', 'a'), f('logo.png', 'b')]);
    expect(codes(cc)).toContain('PATH_CASE_COLLISION');
    expect(cc.ok).toBe(false);
  });

  it('rejects unsupported types and prohibited files', async () => {
    const r = await validateFiles([INDEX, f('run.exe'), f('.env', 'A=1'), f('.git/config', 'x'), f('keys/id_rsa', 'x'), f('server.php', 'x'), f('node_modules/x/index.js', 'x')]);
    expect(r.ok).toBe(false);
    expect(codes(r).filter((c) => c === 'NAME_PROHIBITED').length).toBeGreaterThanOrEqual(4);
    expect(codes(r)).toContain('TYPE_UNSUPPORTED');
  });

  it('detects secrets without echoing them', async () => {
    const pem = '-----BEGIN PRIVATE KEY-----\nMIIE\n-----END PRIVATE KEY-----';
    const r = await validateFiles([INDEX, f('config.js', `const k = "${pem}"`), f('b.js', 'const privateKey = "0x' + 'ab'.repeat(32) + '";'), f('c.js', 'AKIA' + 'ABCDEFGHIJKLMNOP')]);
    expect(r.files.filter((x) => x.issues.some((i) => i.code === 'SECRET_DETECTED'))).toHaveLength(3);
    const dump = JSON.stringify(r.files.map((x) => x.issues));
    expect(dump).not.toContain('MIIE');
    expect(dump).not.toContain('abab');
    expect(r.disclaimer).toMatch(/do not guarantee/i);
  });

  it('requires an entry point', async () => {
    const r = await validateFiles([f('about.html')]);
    expect(codes(r)).toContain('NO_ENTRY_POINT');
    expect(r.ok).toBe(false);
    expect((await validateFiles([])).globalIssues.map((i) => i.code)).toContain('NO_FILES');
  });

  it('strips a single common root folder and says so', async () => {
    const r = await validateFiles([f('dist/index.html'), f('dist/a.css')]);
    expect(r.ok).toBe(true);
    expect(r.accepted.map((a) => a.path)).toEqual(['a.css', 'index.html']);
    expect(r.warnings.some((w) => w.code === 'ROOT_FOLDER_STRIPPED')).toBe(true);
  });

  it('warns about external references, backend calls, wallet code and service workers', async () => {
    const r = await validateFiles([
      f('index.html', '<script src="https://cdn.example.org/x.js"></script>'),
      f('app.js', "fetch('/api/balance'); window.ethereum; navigator.serviceWorker.register('/sw2.js')"),
    ]);
    expect(r.ok).toBe(true);
    const w = r.warnings.map((x) => x.code);
    expect(w).toEqual(expect.arrayContaining(['EXTERNAL_REFERENCES', 'BACKEND_CALLS', 'WALLET_CODE', 'SERVICE_WORKER']));
  });

  describe('limit boundaries', () => {
    const lim = { ...DEFAULT_LIMITS, maxFiles: 3, maxFileBytes: 10, maxPublishedBytes: 25 };
    it('file count: N passes, N+1 fails', async () => {
      const idx = f('index.html', 'x');
      expect((await validateFiles([idx, f('a.txt'), f('b.txt')], { limits: lim })).ok).toBe(true);
      const r = await validateFiles([idx, f('a.txt'), f('b.txt'), f('c.txt')], { limits: lim });
      expect(r.ok).toBe(false);
      expect(codes(r)).toContain('TOO_MANY_FILES');
    });
    it('per-file size: limit passes, limit+1 fails', async () => {
      expect((await validateFiles([f('index.html', 'a'.repeat(10))], { limits: lim })).ok).toBe(true);
      expect(codes(await validateFiles([f('index.html', 'a'.repeat(11))], { limits: lim }))).toContain('FILE_TOO_LARGE');
    });
    it('total size: limit passes, limit+1 fails', async () => {
      const ok = await validateFiles([f('index.html', 'a'.repeat(10)), f('a.txt', 'a'.repeat(10)), f('b.txt', 'a'.repeat(5))], { limits: lim });
      expect(ok.ok).toBe(true);
      expect(codes(await validateFiles([f('index.html', 'a'.repeat(10)), f('a.txt', 'a'.repeat(10)), f('b.txt', 'a'.repeat(6))], { limits: lim }))).toContain('TOTAL_TOO_LARGE');
    });
  });
});

describe('validateArchive / readZip', () => {
  it('accepts a normal zip produced by a standard tool', async () => {
    const zip = zipSync({ 'index.html': text('<html></html>'), 'assets/app.js': text('1') });
    const r = await validateArchive(zip);
    expect(r.ok).toBe(true);
    expect(r.totals.acceptedFiles).toBe(2);
  });

  it('rejects non-zip data and oversized archives', async () => {
    expect((await validateArchive(text('not a zip at all, definitely not'))).ok).toBe(false);
    const big = zipSync({ 'index.html': text('x'.repeat(2000)) });
    const r = await validateArchive(big, { limits: { maxArchiveBytes: 10 } });
    expect(r.ok).toBe(false);
    expect(r.globalIssues[0]?.code).toBe('ARCHIVE_REJECTED');
  });

  it('rejects symlink entries', async () => {
    const z = makeZip([
      { name: 'index.html', data: 'ok' },
      { name: 'link.js', data: 'target', externalAttr: SYMLINK_ATTR },
    ]);
    const r = await validateArchive(z);
    expect(r.ok).toBe(false);
    expect(readZip(z, DEFAULT_LIMITS).issues.map((i) => i.code)).toContain('ENTRY_SYMLINK');
  });

  it('rejects encrypted entries', async () => {
    const z = makeZip([
      { name: 'index.html', data: 'ok' },
      { name: 's.js', data: 'x', flags: 0x801 },
    ]);
    expect(readZip(z, DEFAULT_LIMITS).issues.map((i) => i.code)).toContain('ENTRY_ENCRYPTED');
  });

  it('rejects traversal names carried inside a zip', async () => {
    const r = await validateArchive(
      makeZip([
        { name: 'index.html', data: 'ok' },
        { name: '../../etc/passwd', data: 'x' },
        { name: 'a/../../b.js', data: 'x' },
      ]),
    );
    expect(r.ok).toBe(false);
    expect(r.files.filter((x) => x.issues.some((i) => i.code === 'PATH_INVALID'))).toHaveLength(2);
  });

  it('rejects legacy-encoded (non UTF-8 flagged) non-ASCII names', () => {
    const z = makeZip([{ name: Uint8Array.from([0x63, 0x61, 0x66, 0xe9, 0x2e, 0x74, 0x78, 0x74]), data: 'x', flags: 0 }]);
    expect(readZip(z, DEFAULT_LIMITS).issues.map((i) => i.code)).toContain('ENTRY_NAME_ENCODING');
  });

  it('stops a decompression bomb that lies about its size', () => {
    const z = makeZip([{ name: 'index.html', data: new Uint8Array(5_000_000), declaredSize: 100 }]);
    const r = readZip(z, DEFAULT_LIMITS);
    expect(r.entries).toHaveLength(0);
    expect(r.issues.map((i) => i.code)).toContain('ENTRY_TOO_LARGE');
  });

  it('rejects declared sizes beyond limits before expanding', () => {
    const z = makeZip([{ name: 'a.txt', data: 'x', declaredSize: DEFAULT_LIMITS.maxFileBytes + 1 }]);
    expect(readZip(z, DEFAULT_LIMITS).issues.map((i) => i.code)).toContain('ENTRY_TOO_LARGE');
    const many = makeZip([
      { name: 'a.txt', data: 'x', declaredSize: 1 },
      { name: 'b.txt', data: 'x', declaredSize: 1 },
    ]);
    expect(readZip(many, { ...DEFAULT_LIMITS, maxExpandedBytes: 1 }).fatal).toBe(true);
  });

  it('detects CRC corruption and unsupported compression', () => {
    expect(readZip(makeZip([{ name: 'a.txt', data: 'hello', crc: 1 }]), DEFAULT_LIMITS).issues.map((i) => i.code)).toContain('ENTRY_CRC');
    const z = makeZip([{ name: 'a.txt', data: 'hello', method: 0 }]);
    new DataView(z.buffer).setUint16(z.length - 22 - 46 - 5 /* name */ + 10, 12, true); // patch CD method -> bzip2
    expect(readZip(z, DEFAULT_LIMITS).issues.map((i) => i.code)).toContain('ENTRY_COMPRESSION');
  });

  it('counts directory entries but never publishes them', async () => {
    const z = makeZip([
      { name: 'assets/', data: '', method: 0 },
      { name: 'index.html', data: 'ok' },
    ]);
    const r = readZip(z, DEFAULT_LIMITS);
    expect(r.directories).toBe(1);
    expect(r.entries.map((e) => e.name)).toEqual(['index.html']);
  });
});
