import { describe, expect, it } from 'vitest';
import { createHash } from 'node:crypto';
import { bytesToHex, hexToBytes, sha256Hex, sha256Prefixed, ZERO_SHA256 } from '../src/hash.ts';
import { canonicalJson, digestOf } from '../src/canonical.ts';
import { comparePaths, normalizeArchivePath, collisionKey, MAX_PATH_CHARS } from '../src/path.ts';

describe('sha256 known vectors', () => {
  it('empty input', async () => expect(await sha256Hex(new Uint8Array())).toBe('e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855'));
  it('"abc"', async () => expect(await sha256Hex('abc')).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad'));
  it('binary 0..255 equals node:crypto', async () => {
    const b = Uint8Array.from({ length: 256 }, (_, i) => i);
    expect(await sha256Hex(b)).toBe(createHash('sha256').update(b).digest('hex'));
    expect(await sha256Hex(b)).toBe('40aff2e9d2d8922e47afd4648e6967497158785fbd1da870e7110266bf944880');
  });
  it('multi-megabyte input equals node:crypto', async () => {
    const b = new Uint8Array(3_000_001).map((_, i) => (i * 31) & 255);
    expect(await sha256Hex(b)).toBe(createHash('sha256').update(b).digest('hex'));
  });
  it('prefixed form and zero constant', async () => {
    expect(await sha256Prefixed('abc')).toBe('0xba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
    expect(ZERO_SHA256).toHaveLength(66);
  });
  it('hex round trip and rejection', () => {
    expect(bytesToHex(hexToBytes('0x00ff10'))).toBe('00ff10');
    expect(() => hexToBytes('0xabc')).toThrow();
    expect(() => hexToBytes('zz')).toThrow();
  });
});

describe('canonicalJson', () => {
  it('sorts keys, no whitespace', () => expect(canonicalJson({ b: 1, a: [true, null, 'x'], c: { z: 0, y: 'é' } })).toBe('{"a":[true,null,"x"],"b":1,"c":{"y":"é","z":0}}'));
  it('is independent of insertion order', () => expect(canonicalJson({ a: 1, b: 2 })).toBe(canonicalJson({ b: 2, a: 1 })));
  it('rejects floats, undefined, NaN, bigint, Date, lone surrogates', () => {
    expect(() => canonicalJson({ a: 1.5 })).toThrow();
    expect(() => canonicalJson({ a: undefined })).toThrow();
    expect(() => canonicalJson({ a: NaN })).toThrow();
    expect(() => canonicalJson({ a: 1n })).toThrow();
    expect(() => canonicalJson({ a: new Date() })).toThrow();
    expect(() => canonicalJson({ a: '\ud800' })).toThrow();
  });
  it('digest format and known vector', async () => {
    expect(await digestOf({})).toBe('sha256:44136fa355b3678a1146ad16f7e8649e94fb4fc21fe77e8310c060f61caaff8a');
    expect(await digestOf({ a: 1 })).toMatch(/^sha256:[0-9a-f]{64}$/);
  });
});

describe('normalizeArchivePath', () => {
  const ok = (p: string) => {
    const r = normalizeArchivePath(p);
    expect(r.ok).toBe(true);
    return r.ok ? r.path : '';
  };
  const bad = (p: unknown, reason: string) => {
    const r = normalizeArchivePath(p);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.reason).toBe(reason);
  };

  it('accepts ordinary paths', () => {
    expect(ok('index.html')).toBe('index.html');
    expect(ok('assets/app.js')).toBe('assets/app.js');
    expect(ok('.well-known/x.json')).toBe('.well-known/x.json');
  });
  it('rejects traversal, absolute, drive letters, backslashes', () => {
    bad('../x', 'TRAVERSAL');
    bad('a/../b', 'TRAVERSAL');
    bad('a/..', 'TRAVERSAL');
    bad('/etc/passwd', 'ABSOLUTE');
    bad('C:/x', 'DRIVE_LETTER');
    bad('a\\b', 'BACKSLASH');
    bad('..\\x', 'BACKSLASH');
  });
  it('rejects dot and empty segments, directories', () => {
    bad('./a', 'DOT_SEGMENT');
    bad('a//b', 'EMPTY_SEGMENT');
    bad('a/', 'TRAILING_SLASH');
    bad('', 'EMPTY');
    bad(undefined, 'EMPTY');
    bad(42, 'EMPTY');
  });
  it('rejects ambiguous encodings and url syntax', () => {
    bad('a%2e%2e/b', 'AMBIGUOUS_CHAR');
    bad('a?b', 'AMBIGUOUS_CHAR');
    bad('a#b', 'AMBIGUOUS_CHAR');
  });
  it('rejects control, bidi, zero-width and lone surrogates', () => {
    bad('a\u0000b', 'CONTROL_CHAR');
    bad('a\nb', 'CONTROL_CHAR');
    bad('a\u202eb', 'BIDI_OR_INVISIBLE');
    bad('a\u200bb', 'BIDI_OR_INVISIBLE');
    bad('a\ud800b', 'INVALID_UTF16');
  });
  it('rejects reserved and awkward names', () => {
    bad('con', 'RESERVED_NAME');
    bad('nul.txt', 'RESERVED_NAME');
    bad('a./b', 'TRAILING_DOT_OR_SPACE');
    bad('a /b', 'TRAILING_DOT_OR_SPACE');
    bad('sw.js', 'GATEWAY_RESERVED');
    bad('.tape/status', 'GATEWAY_RESERVED');
  });
  it('enforces length limits at the boundary', () => {
    ok('a'.repeat(100) + '/' + 'b'.repeat(100));
    bad('a'.repeat(MAX_PATH_CHARS + 1), 'TOO_LONG');
    bad('a'.repeat(121), 'SEGMENT_TOO_LONG');
    ok('a'.repeat(120));
    bad(Array.from({ length: 30 }, () => 'abcdefgh').join('/'), 'TOO_LONG');
  });
  it('normalises Unicode to NFC and reports the change', () => {
    const nfd = 'cafe\u0301.txt';
    const r = normalizeArchivePath(nfd);
    expect(r.ok && r.path).toBe('caf\u00e9.txt');
    expect(r.ok && r.changed).toBe(true);
    expect(collisionKey(nfd)).toBe(collisionKey('caf\u00e9.txt'));
  });
  it('orders paths by UTF-8 bytes independent of locale', () => {
    const arr = ['b', 'a', 'B', 'é', 'e', 'z', 'Z', '😀'];
    expect(arr.sort(comparePaths)).toEqual(['B', 'Z', 'a', 'b', 'e', 'z', 'é', '😀']);
  });
});
