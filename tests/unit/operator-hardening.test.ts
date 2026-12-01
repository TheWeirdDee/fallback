// Regression tests for the operator hardening fixes from the 1 December 2026 audit (findings 3, 4 and 5).
// Pure in-process checks: an in-memory database, no chain, no network, no wallet.
import { createHash } from 'node:crypto';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { appConfig, assertSeparateOrigins, resetConfigForTests } from '../../apps/operator/src/lib/config.ts';
import { getDb, openDb } from '../../apps/operator/src/lib/db.ts';
import { cookieOptions, sessionInfoFromToken } from '../../apps/operator/src/lib/auth.ts';
import { readBodyLimited } from '../../apps/operator/src/lib/http.ts';

const OP1 = '0x0000000000000000000000000000000000000001';
const OP2 = '0x0000000000000000000000000000000000000002';
const sha = (t: string) => createHash('sha256').update(t).digest('hex');
const g = globalThis as unknown as { __fallbackDb?: unknown; __fallbackDbPath?: string };

function useMemoryDb() {
  g.__fallbackDb = openDb(':memory:');
  g.__fallbackDbPath = appConfig().dbPath;
}

describe('finding 3: the recovery portal can never share the dashboard hostname', () => {
  it('rejects the same hostname on different ports (cookies ignore ports)', () => {
    expect(() => assertSeparateOrigins('https://example.invalid:3000', 'https://example.invalid:3100')).toThrow(/different hostname/);
    expect(() => assertSeparateOrigins('http://localhost:3000', 'http://localhost:3100')).toThrow(/different hostname/);
  });
  it('accepts a recovery host below the operator host: the session cookie is host-only, so it never reaches subdomains', () => {
    expect(() => assertSeparateOrigins('https://fallback.example', 'https://recover.fallback.example')).not.toThrow();
  });
  it('accepts distinct hostnames, including the local defaults', () => {
    expect(() => assertSeparateOrigins('https://app.fallback.example', 'https://recover.fallback.example')).not.toThrow();
    expect(() => assertSeparateOrigins('http://localhost:3000', 'http://127.0.0.1:3100')).not.toThrow();
  });
  it('the session cookie is host-only (no Domain attribute), so it never reaches another host or a subdomain', () => {
    process.env.FALLBACK_OPERATOR_ORIGIN = 'https://fallback.example';
    process.env.FALLBACK_RECOVERY_ORIGIN = 'https://recover.fallback.example';
    resetConfigForTests();
    const o = cookieOptions(Date.now() + 1000) as Record<string, unknown>;
    expect('domain' in o).toBe(false);
    expect(o).toMatchObject({ httpOnly: true, sameSite: 'strict', secure: true, path: '/' });
  });
  it('the configuration refuses to start with only a port difference', () => {
    process.env.FALLBACK_OPERATOR_ORIGIN = 'https://example.invalid:3000';
    process.env.FALLBACK_RECOVERY_ORIGIN = 'https://example.invalid:3100';
    resetConfigForTests();
    expect(() => appConfig()).toThrow(/different hostname/);
  });
});

describe('finding 4: rotating the operator ends the old operator’s sessions', () => {
  beforeEach(() => {
    process.env.FALLBACK_CHAIN_ENV = 'fork';
    process.env.FALLBACK_OPERATOR_ORIGIN = 'http://localhost:3000';
    process.env.FALLBACK_RECOVERY_ORIGIN = 'http://127.0.0.1:3100';
    process.env.FALLBACK_OPERATOR_ADDRESS = OP1;
    resetConfigForTests();
    useMemoryDb();
  });
  afterEach(() => {
    g.__fallbackDb = undefined;
    resetConfigForTests();
  });

  it('a valid session works while its operator is configured, and stops working (and is deleted) after rotation', () => {
    const token = 'tok-' + Math.random();
    getDb()
      .prepare('INSERT INTO sessions (token_hash,address,created_at,expires_at,preview) VALUES (?,?,?,?,0)')
      .run(sha(token), OP1, Date.now(), Date.now() + 60_000);
    expect(sessionInfoFromToken(token)?.address).toBe(OP1);

    process.env.FALLBACK_OPERATOR_ADDRESS = OP2; // restart with a new operator, same database
    resetConfigForTests();
    expect(sessionInfoFromToken(token)).toBeNull();
    expect(getDb().prepare('SELECT COUNT(*) AS n FROM sessions').get()).toEqual({ n: 0 });
  });

  it('expired sessions are refused even for the configured operator', () => {
    const token = 'old-' + Math.random();
    getDb()
      .prepare('INSERT INTO sessions (token_hash,address,created_at,expires_at,preview) VALUES (?,?,?,?,0)')
      .run(sha(token), OP1, Date.now() - 120_000, Date.now() - 60_000);
    expect(sessionInfoFromToken(token)).toBeNull();
  });
});

describe('finding 5: request bodies are limited while streaming, not after buffering', () => {
  const streamOf = (chunks: number, size: number) =>
    new ReadableStream<Uint8Array>({
      start(c) {
        for (let i = 0; i < chunks; i++) c.enqueue(new Uint8Array(size));
        c.close();
      },
    });
  const req = (body: ReadableStream<Uint8Array>, headers: Record<string, string> = {}) => new Request('http://localhost/x', { method: 'POST', body, headers, duplex: 'half' } as RequestInit);

  it('rejects a body over the limit that declares no Content-Length', async () => {
    await expect(readBodyLimited(req(streamOf(10, 1024)), 4096)).rejects.toMatchObject({ status: 413, code: 'TOO_LARGE' });
  });
  it('rejects a body larger than its (false) Content-Length claims', async () => {
    await expect(readBodyLimited(req(streamOf(10, 1024), { 'content-length': '10' }), 4096)).rejects.toMatchObject({ status: 413 });
  });
  it('rejects early on an honest Content-Length over the limit', async () => {
    await expect(readBodyLimited(req(streamOf(1, 10), { 'content-length': '999999' }), 4096)).rejects.toMatchObject({ status: 413 });
  });
  it('returns the exact bytes of a body within the limit', async () => {
    const out = await readBodyLimited(req(streamOf(3, 1000)), 4096);
    expect(out.byteLength).toBe(3000);
  });
});
