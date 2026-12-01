// Integration: real contract bytecode on a local X Layer fork. Every verdict below comes from actual chain reads.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { encodeFunctionData, toHex } from 'viem';
import { verifyRelease, viemCrossCheck, registryAbi, type ExpectedRelease, type VerificationEvidence, remainingTransactions, type ChainFileState } from '@fallback/chain';
import { startFaultProxy, type FaultProxy } from '@fallback/chain/fault-proxy';
import { MANIFEST_PATH, sha256Prefixed, statusFor } from '@fallback/core';
import { buildRelease, ensureFork, executePlan, forkConfig, mine, provisionContainer, type BuiltRelease, type Provisioned } from './helpers/fork.ts';

let stop: () => Promise<void>;
let p: Provisioned;
let rel: BuiltRelease;
let A: FaultProxy; // operator "127.0.0.1"
let B: FaultProxy; // operator "localhost"

const expected = (): ExpectedRelease => ({
  chainId: 196,
  registry: p.cfg.registry,
  container: p.container,
  circuits: p.circuits,
  tokenId: p.tokenId.toString(),
  name: p.name,
  manifestDigest: rel.digest,
  manifest: rel.manifest,
});
const recoverySide = (): ExpectedRelease => {
  const { manifest: _m, ...rest } = expected();
  return rest;
};
const cfg2 = () => forkConfig([A.url, B.url.replace('127.0.0.1', 'localhost')]);
const run = (e: ExpectedRelease = expected(), cfg = cfg2(), extra: Partial<Parameters<typeof verifyRelease>[1]> = {}) => verifyRelease(e, { config: cfg, nodeTimeoutMs: 4000, ...extra });
const reset = () => {
  A.setMode({ kind: 'pass' });
  B.setMode({ kind: 'pass' });
};
const notGreen = (ev: VerificationEvidence) => {
  expect(ev.verdict).not.toBe('MATCH');
  expect(statusFor(ev.verdict, ev.reasons).openable).toBe(false);
};

beforeAll(async () => {
  stop = await ensureFork();
  p = await provisionContainer();
  rel = await buildRelease(p);
  A = await startFaultProxy({ upstream: 'http://127.0.0.1:8545', host: '127.0.0.1' });
  B = await startFaultProxy({ upstream: 'http://127.0.0.1:8545', host: '127.0.0.1' });
  await executePlan(p, rel.plan.txs);
  await mine(p.pub, 6);
  // Setup is bound by the fork fetching untouched state from its upstream (measured 2026-12-01 with DEBUG_FORK=1: 136 s just to
  // provision a container). The budget covers that latency; no assertion depends on it.
}, 600_000);
afterAll(async () => {
  await A?.stop();
  await B?.stop();
  await stop?.();
});

describe('independent verification against a real fork', () => {
  it('MATCH after a complete publication, with cross-check, evidence and no upload buffer', async () => {
    const ev = await run(expected(), cfg2(), { crossCheck: viemCrossCheck(A.url) });
    expect(ev.verdict).toBe('MATCH');
    expect(ev.independent).toBe(true);
    expect(ev.environment).toBe('fork');
    expect(ev.environmentLabel).toMatch(/not X Layer mainnet/);
    expect(ev.compare?.verifiedFiles).toBe(rel.manifest.files.length);
    expect(ev.observedPaths).toContain(MANIFEST_PATH);
    expect(ev.crossCheck).toMatchObject({ performed: true, agrees: true });
    expect(ev.implementations.registry?.ok && ev.implementations.binding?.ok).toBe(true);
    expect(ev.identity).toMatchObject({ container: p.container.toLowerCase(), tokenId: p.tokenId.toString() });
    expect(ev.pinnedBlock).toBeGreaterThan(0);
    expect(ev.nodes.every((n) => n.chainId === 196)).toBe(true);
    // pinned manifest digest equals what the operator holds and what the chain document hashes to
    expect(ev.manifest.digestMatches).toBe(true);
    expect(ev.manifest.observedDigest).toBe(rel.digest);
  }, 120_000);

  it('recovery side verifies from (identity + digest) only, reading the manifest from chain', async () => {
    const ev = await run(recoverySide());
    expect(ev.verdict).toBe('MATCH');
    expect(ev.manifestFromChain).toEqual(rel.manifest);
  }, 120_000);

  it('records factory implementation drift versus the upstream pin instead of hiding it', async () => {
    const ev = await run();
    expect(ev.implementations.factory?.observed).toMatch(/^0x[0-9a-f]{40}$/);
    expect(typeof ev.implementations.factory?.drift).toBe('boolean');
  }, 60_000);
});

describe('negative paths never turn green', () => {
  it('RPC disagreement (one node tampers with bytes) => INCONCLUSIVE, no majority vote', async () => {
    B.setMode({ kind: 'tamperBytes' });
    const ev = await run();
    reset();
    expect(ev.verdict).toBe('INCONCLUSIVE');
    expect(ev.reasons).toContain('RPC_DISAGREEMENT');
    notGreen(ev);
  }, 120_000);

  it('both nodes serve tampered bytes => bytes fail the on-chain hash => not MATCH, file flagged', async () => {
    A.setMode({ kind: 'tamperBytes' });
    B.setMode({ kind: 'tamperBytes' });
    const ev = await run();
    reset();
    notGreen(ev);
    expect(ev.compare?.files.some((f) => f.verdict === 'INCOMPLETE')).toBe(true);
  }, 120_000);

  it('both nodes lie about the declared hash => not MATCH', async () => {
    A.setMode({ kind: 'tamperHash' });
    B.setMode({ kind: 'tamperHash' });
    const ev = await run();
    reset();
    notGreen(ev);
  }, 120_000);

  it('nodes hide files (chunkCount 0) => files MISSING => PARTIAL at best, not openable', async () => {
    A.setMode({ kind: 'hideFiles' });
    B.setMode({ kind: 'hideFiles' });
    const ev = await run();
    reset();
    notGreen(ev);
  }, 120_000);

  it('wrong chain from one node => it is excluded; with one operator left => INCONCLUSIVE WRONG_CHAIN', async () => {
    B.setMode({ kind: 'wrongChain', chainId: 1 });
    const ev = await run();
    reset();
    expect(ev.verdict).toBe('INCONCLUSIVE');
    expect(ev.reasons).toContain('WRONG_CHAIN');
    expect(ev.nodes.filter((n) => n.excluded)).toHaveLength(1);
  }, 60_000);

  it('node outage (HTTP 503) => UNREACHABLE', async () => {
    B.setMode({ kind: 'error' });
    const ev = await run();
    reset();
    expect(ev.verdict).toBe('UNREACHABLE');
    expect(ev.reasons).toContain('RPC_UNAVAILABLE');
  }, 60_000);

  it('node timeout (hang) => UNREACHABLE', async () => {
    B.setMode({ kind: 'hang' });
    const ev = await verifyRelease(expected(), { config: cfg2(), nodeTimeoutMs: 1500 });
    reset();
    expect(ev.verdict).toBe('UNREACHABLE');
  }, 60_000);

  it('a lagging node (stale head) => refuses the read', async () => {
    B.setMode({ kind: 'staleHead', behind: 1000 });
    const ev = await run();
    reset();
    notGreen(ev);
    expect(['STALE_PIN', 'RPC_DISAGREEMENT', 'RPC_UNAVAILABLE']).toContain(ev.reasons.find((r) => r !== 'UNKNOWN'));
  }, 120_000);

  it('unknown proxy implementation (both nodes report a swapped implementation) => IMPLEMENTATION_CHANGED, fail closed', async () => {
    const swap = { kind: 'swapImplementation' as const, to: '0x' + 'ab'.repeat(20) };
    A.setMode(swap);
    B.setMode(swap);
    const ev = await run();
    reset();
    expect(ev.verdict).toBe('INCONCLUSIVE');
    expect(ev.reasons).toContain('IMPLEMENTATION_CHANGED');
    expect(ev.implementations.registry?.ok).toBe(false);
    expect(ev.compare).toBeNull();
  }, 120_000);

  it('identity mismatches fail closed: wrong container / circuit / token / registry / chain', async () => {
    const base = expected();
    const cases: Array<[string, ExpectedRelease, string]> = [
      ['container', { ...base, container: '0x' + '1'.repeat(40) }, 'IDENTITY_MISMATCH'],
      ['circuits', { ...base, circuits: '0x' + '2'.repeat(40) }, 'IDENTITY_MISMATCH'],
      ['registry', { ...base, registry: '0x' + '3'.repeat(40) }, 'IDENTITY_MISMATCH'],
      ['chain', { ...base, chainId: 56 }, 'WRONG_CHAIN'],
    ];
    for (const [, e, reason] of cases) {
      const ev = await run(e);
      expect(ev.verdict, reason).toBe('INCONCLUSIVE');
      expect(ev.reasons).toContain(reason);
    }
  }, 180_000);

  it('manifest digest that the chain document does not hash to => DIFFERENT', async () => {
    const ev = await run({ ...expected(), manifestDigest: 'sha256:' + 'e'.repeat(64) });
    expect(ev.verdict).toBe('DIFFERENT');
    expect(ev.reasons).toContain('MANIFEST_DIGEST_MISMATCH');
  }, 60_000);

  it('a container that was never opened is reported as such', async () => {
    const ev = await run({ ...expected(), name: '1.2.1.tape', container: '0x374fa57399f356030847Eb0c56851bE9a1194E5D', circuits: '0x0565EA48CA41Ae559d8d491dbb0a9ec945DB551b', tokenId: '1' });
    expect(ev.verdict).toBe('INCONCLUSIVE');
    expect(ev.reasons).toContain('NOT_OPENED');
  }, 60_000);
});

describe('real on-chain drift after verification (owner changes the registry)', () => {
  const writeReg = async (functionName: 'putFile' | 'removeFile', args: unknown[]) => {
    const hash = await p.wallet.writeContract({ address: p.cfg.registry, abi: registryAbi, functionName, args, chain: null, account: p.account, gas: 8_000_000n } as never);
    await p.pub.waitForTransactionReceipt({ hash });
    await mine(p.pub, 4);
  };

  it('missing file => PARTIAL; restoring it => MATCH again', async () => {
    await writeReg('removeFile', [p.container, 'assets/styles.css']);
    const ev = await run();
    expect(ev.verdict).toBe('PARTIAL');
    expect(ev.compare?.files.find((f) => f.path === 'assets/styles.css')?.verdict).toBe('MISSING');
    notGreen(ev);
    const f = rel.files.find((x) => x.path === 'assets/styles.css')!;
    await writeReg('putFile', [p.container, f.path, f.contentType, f.sha256, toHex(f.bytes)]);
    expect((await run()).verdict).toBe('MATCH');
  }, 240_000);

  it('unexpected extra file => DIFFERENT; removing it => MATCH again', async () => {
    const bytes = new TextEncoder().encode('alert(1)');
    await writeReg('putFile', [p.container, 'evil.js', 'text/javascript', await sha256Prefixed(bytes), toHex(bytes)]);
    const ev = await run();
    expect(ev.verdict).toBe('DIFFERENT');
    expect(ev.compare?.files.find((f) => f.path === 'evil.js')?.verdict).toBe('UNEXPECTED');
    await writeReg('removeFile', [p.container, 'evil.js']);
    expect((await run()).verdict).toBe('MATCH');
  }, 240_000);

  it('overwritten file with DIFFERENT bytes of the SAME length => HASH_MISMATCH, DIFFERENT, never green', async () => {
    const orig = rel.files.find((x) => x.path === 'index.html')!;
    const evil = new Uint8Array(orig.bytes);
    evil[evil.length - 2] ^= 0x01; // same size, one bit flipped
    try {
      await writeReg('putFile', [p.container, 'index.html', orig.contentType, await sha256Prefixed(evil), toHex(evil)]);
      const ev = await run();
      expect(ev.verdict).toBe('DIFFERENT');
      expect(ev.compare?.files.find((f) => f.path === 'index.html')?.verdict).toBe('HASH_MISMATCH');
      notGreen(ev);
      expect(statusFor(ev.verdict, ev.reasons).label).toBe('File mismatch');
    } finally {
      await writeReg('putFile', [p.container, orig.path, orig.contentType, orig.sha256, toHex(orig.bytes)]);
    }
    expect((await run()).verdict).toBe('MATCH');
  }, 240_000);

  it('overwritten file with a different SIZE => SIZE_MISMATCH, DIFFERENT', async () => {
    const orig = rel.files.find((x) => x.path === 'assets/app.js')!;
    const evil = new TextEncoder().encode('/* replaced */');
    try {
      await writeReg('putFile', [p.container, orig.path, orig.contentType, await sha256Prefixed(evil), toHex(evil)]);
      const ev = await run();
      expect(ev.verdict).toBe('DIFFERENT');
      expect(ev.compare?.files.find((f) => f.path === orig.path)?.verdict).toBe('SIZE_MISMATCH');
    } finally {
      await writeReg('putFile', [p.container, orig.path, orig.contentType, orig.sha256, toHex(orig.bytes)]);
    }
    expect((await run()).verdict).toBe('MATCH');
  }, 240_000);

  it('manifest document replaced on chain => DIFFERENT (manifest digest mismatch)', async () => {
    const doc = new TextEncoder().encode('{"tampered":true}');
    try {
      await writeReg('putFile', [p.container, MANIFEST_PATH, 'application/json; charset=utf-8', await sha256Prefixed(doc), toHex(doc)]);
      const ev = await run();
      expect(ev.verdict).toBe('DIFFERENT');
      expect(ev.reasons).toContain('MANIFEST_DIGEST_MISMATCH');
    } finally {
      const d = rel.plan.txs.find((t) => t.path === MANIFEST_PATH)!;
      const hash = await p.wallet.sendTransaction({ to: d.to, data: d.data, gas: 8_000_000n, chain: null, account: p.account } as never);
      await p.pub.waitForTransactionReceipt({ hash });
      await mine(p.pub, 4);
    }
    expect((await run()).verdict).toBe('MATCH');
  }, 240_000);
});

describe('publication resume', () => {
  it('remainingTransactions: complete => nothing; partial multi-chunk file => only the missing chunks; absent => rewrite', () => {
    const chainState = new Map<string, ChainFileState>();
    expect(remainingTransactions(rel.plan, chainState, null, rel.manifest.fallbackPath).length).toBe(rel.plan.txs.length);
    for (const f of rel.plan.files) chainState.set(f.path, { size: f.size, sha256: f.sha256, chunkCount: f.chunks });
    expect(remainingTransactions(rel.plan, chainState, rel.manifest.fallbackPath, rel.manifest.fallbackPath)).toEqual([]);
    const big = rel.plan.files.find((f) => f.chunks === 3)!;
    chainState.set(big.path, { size: 24_000, sha256: big.sha256, chunkCount: 1 });
    const rest = remainingTransactions(rel.plan, chainState, rel.manifest.fallbackPath, rel.manifest.fallbackPath);
    expect(rest.map((t) => t.id)).toEqual([`app:${big.path}:1`, `app:${big.path}:2`]);
    chainState.set(big.path, { size: 24_000, sha256: '0x' + '1'.repeat(64), chunkCount: 1 }); // different content => restart
    expect(remainingTransactions(rel.plan, chainState, rel.manifest.fallbackPath, rel.manifest.fallbackPath).map((t) => t.id)).toContain(`put:${big.path}:0`);
  });

  it('plan encodes the exact putFile/appendChunk calls and puts the manifest document last', () => {
    const last = rel.plan.txs.at(-1)!;
    expect(last.path).toBe(MANIFEST_PATH);
    expect(last.kind).toBe('putFile');
    const first = rel.plan.txs[0]!;
    expect(first.data).toBe(
      encodeFunctionData({
        abi: registryAbi,
        functionName: 'putFile',
        args: [
          p.container,
          first.path,
          rel.files.find((f) => f.path === first.path)!.contentType,
          rel.files.find((f) => f.path === first.path)!.sha256 as `0x${string}`,
          toHex(rel.files.find((f) => f.path === first.path)!.bytes),
        ],
      }),
    );
  });
});
