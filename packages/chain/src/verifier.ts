// eslint-disable-next-line @typescript-eslint/triple-slash-reference -- ambient typings for the vendored, untyped kernel subpaths
/// <reference path="./kernel-shims.d.ts" />
// INDEPENDENT verification (PRD 5.4). Guarantees by construction:
//  * It never receives the upload buffer or local archive. Inputs are an identity (what the release claims) and
//    either an expected manifest (operator side) or just a digest (recovery side: the manifest is read from chain
//    and must hash to that digest).
//  * It builds a fresh kernel + empty cache per run, so nothing the publisher touched can leak in.
//  * Reads need exact agreement of >= 2 operators at one pinned block; ERC-1967 implementations are pinned;
//    every file's length and SHA-256 are re-computed here with the core hasher, not trusted from the kernel.
//  * Any failure maps to UNREACHABLE / INCONCLUSIVE / PARTIAL / DIFFERENT. Only a complete, exact match is MATCH.
import { createChainKernel } from '@tapekit/kernel/kernel';
import { setLocale, createMemoryCache } from '@tapekit/kernel';
import {
  compareToManifest,
  expectedOnchainPaths,
  MANIFEST_PATH,
  parseManifestBytes,
  sha256Hex,
  sha256Prefixed,
  type CompareResult,
  type Manifest,
  type ObservedFile,
  type OverallResult,
  type Reason,
} from '@fallback/core';
import { type Address, type ChainConfig, type Environment, IMPL_SLOT, KERNEL_PIN } from './config.ts';
import { classifyReadError } from './errors.ts';

setLocale('en');

export interface ExpectedRelease {
  chainId: number;
  registry: string;
  container: string;
  circuits: string;
  tokenId: string;
  /** canonical on-chain name, e.g. 27.2.2.tape */
  name: string;
  manifestDigest: string;
  /** operator side: the manifest being verified. Recovery side: omitted (read from chain and digest-checked). */
  manifest?: Manifest;
}

export type CrossCheck = (args: { block: bigint; registry: Address; container: Address; paths: string[] }) => Promise<Array<{ path: string; size: number; sha256: string; chunkCount: number }>>;

export interface VerifyOptions {
  config: ChainConfig;
  fetchImpl?: typeof fetch;
  crossCheck?: CrossCheck;
  now?: () => number;
  nodeTimeoutMs?: number;
  /** Called ONLY for files whose bytes matched the manifest in a run whose final verdict is MATCH. Lets a viewer render the exact verified bytes without re-fetching. */
  onVerifiedFile?: (path: string, bytes: Uint8Array, contentType: string) => void;
}

export interface NodeReport {
  url: string;
  operator: string;
  chainId: number | null;
  ok: boolean;
  excluded: boolean;
  error?: string;
  stats?: unknown;
}
export interface ImplReport {
  proxy: string;
  observed: string | null;
  accepted: string[];
  ok: boolean;
}

export interface VerificationEvidence {
  schema: 'fallback.verification/1';
  environment: Environment;
  environmentLabel: string;
  chainId: number;
  startedAt: string;
  completedAt: string;
  durationMs: number;
  independent: true;
  readPath: string;
  nodes: NodeReport[];
  pinnedBlock: number | null;
  safeBlock: number | null;
  finality: 'safe' | 'unconfirmed' | 'unknown';
  identity: {
    name: string;
    container: string;
    circuits: string;
    tokenId: string;
    registry: string;
    holder: string | null;
    opened: boolean | null;
    activated: boolean | null;
    paidVia: string | null;
    paidUntil: string | null;
  } | null;
  implementations: { registry: ImplReport | null; binding: ImplReport | null; factory: { observed: string | null; upstreamPinned: string; drift: boolean } | null };
  verdict: OverallResult;
  reasons: Reason[];
  messages: string[];
  manifest: { expectedDigest: string; observedDigest: string | null; digestMatches: boolean | null; fallbackPath: { expected: string | null; observed: string | null; matches: boolean | null } };
  compare: CompareResult | null;
  observedPaths: string[];
  crossCheck: { performed: boolean; agrees: boolean | null; detail?: string };
  /** parsed manifest read from chain when it verified against the digest (recovery side) */
  manifestFromChain: Manifest | null;
}

const hostOf = (u: string) => {
  try {
    return new URL(u).hostname.toLowerCase();
  } catch {
    return u;
  }
};

async function rpcCall(url: string, method: string, params: unknown[], f: typeof fetch, timeoutMs: number): Promise<unknown> {
  const r = await f(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }), signal: AbortSignal.timeout(timeoutMs) });
  const j = (await r.json()) as { result?: unknown; error?: { message?: string } };
  if (j.error) throw new Error(j.error.message ?? 'rpc error');
  return j.result;
}

export async function verifyRelease(expected: ExpectedRelease, opts: VerifyOptions): Promise<VerificationEvidence> {
  const now = opts.now ?? Date.now;
  const f = opts.fetchImpl ?? fetch;
  const cfg = opts.config;
  const started = now();
  const ev: VerificationEvidence = {
    schema: 'fallback.verification/1',
    environment: cfg.environment,
    environmentLabel: cfg.environment === 'mainnet' ? 'X Layer mainnet' : 'Fork test environment · not X Layer mainnet',
    chainId: cfg.chainId,
    startedAt: new Date(started).toISOString(),
    completedAt: '',
    durationMs: 0,
    independent: true,
    readPath: `TapeKit kernel @${KERNEL_PIN.slice(0, 7)} (>=2 operators agree, pinned block, implementation pin) + core SHA-256 recompute` + (opts.crossCheck ? ' + viem eth_call cross-check' : ''),
    nodes: [],
    pinnedBlock: null,
    safeBlock: null,
    finality: 'unknown',
    identity: null,
    implementations: { registry: null, binding: null, factory: null },
    verdict: 'INCONCLUSIVE',
    reasons: [],
    messages: [],
    manifest: {
      expectedDigest: expected.manifestDigest,
      observedDigest: null,
      digestMatches: null,
      fallbackPath: { expected: expected.manifest?.fallbackPath ?? null, observed: null, matches: null },
    },
    compare: null,
    observedPaths: [],
    crossCheck: { performed: false, agrees: null },
    manifestFromChain: null,
  };
  const finish = (verdict: OverallResult, reasons: Reason[] = [], message?: string): VerificationEvidence => {
    ev.verdict = verdict;
    for (const r of reasons) if (!ev.reasons.includes(r)) ev.reasons.push(r);
    if (message) ev.messages.push(message);
    const end = now();
    ev.completedAt = new Date(end).toISOString();
    ev.durationMs = end - started;
    return ev;
  };

  // 0. the release must describe the chain this config is for
  if (expected.chainId !== cfg.chainId) return finish('INCONCLUSIVE', ['WRONG_CHAIN'], `Release is for chain ${expected.chainId}; this verifier is configured for ${cfg.chainId}.`);
  if (expected.registry.toLowerCase() !== cfg.registry.toLowerCase()) return finish('INCONCLUSIVE', ['IDENTITY_MISMATCH'], 'Release names a registry that is not the pinned X Layer SiteRegistry.');

  // 1. per-node chain id preflight; wrong-chain nodes are excluded
  const nodeTimeout = opts.nodeTimeoutMs ?? 8000;
  ev.nodes = await Promise.all(
    cfg.rpcs.map(async (url): Promise<NodeReport> => {
      const n: NodeReport = { url, operator: cfg.operators?.[url] ?? hostOf(url), chainId: null, ok: false, excluded: false };
      try {
        const id = Number(BigInt((await rpcCall(url, 'eth_chainId', [], f, nodeTimeout)) as string));
        n.chainId = id;
        n.ok = true;
        if (id !== cfg.chainId) {
          n.excluded = true;
          n.error = `reports chain ${id}, expected ${cfg.chainId}`;
        }
      } catch (e) {
        n.error = (e as Error).message;
      }
      return n;
    }),
  );
  const wrong = ev.nodes.filter((n) => n.ok && n.excluded);
  if (wrong.length) ev.reasons.push('WRONG_CHAIN');
  const good = ev.nodes.filter((n) => n.ok && !n.excluded);
  const goodOperators = new Set(good.map((n) => n.operator));
  if (goodOperators.size < 2) {
    if (wrong.length) return finish('INCONCLUSIVE', ['WRONG_CHAIN', 'RPC_UNAVAILABLE'], `Fewer than two operators remain after excluding ${wrong.length} node(s) on the wrong chain.`);
    return finish('UNREACHABLE', ['RPC_UNAVAILABLE'], `Only ${goodOperators.size} chain operator(s) responded; at least 2 independent operators are required.`);
  }

  // 2. fresh kernel (own cache) over the surviving nodes
  const urls = good.map((n) => n.url);
  // Per-node batch size: the kernel's registered limit for known public nodes (its X Layer config records dRPC's free tier at
  // 3), 3 for any other dRPC host, 10 otherwise. dRPC answers a larger batch with HTTP 400, which counts as the node failing,
  // so overstating the limit silently drops an operator and every verification ends "cannot confirm" (found live, 2026-12-01).
  const registered = (cfg.kernelNetwork as { rpcLimits?: Record<string, { maxBatch?: number }> }).rpcLimits ?? {};
  const maxBatchFor = (url: string) => registered[url]?.maxBatch ?? (/(^|\.)drpc\.org$/i.test(hostOf(url)) ? 3 : 10);
  const rpcLimits = Object.fromEntries(good.map((n) => [n.url, { maxBatch: maxBatchFor(n.url), operator: n.operator }]));
  const kernel = createChainKernel({
    network: { ...cfg.kernelNetwork, rpcs: urls, rpcLimits, maxPinLagBlocks: 300 },
    rpcUrls: urls,
    cache: createMemoryCache({ maxBytes: 64 * 1024 * 1024 }),
    fetchImpl: f,
    quorum: 2,
  }) as unknown as KernelLike;

  try {
    // 3. resolve identity at a pinned block, implementation-pinned
    const res = await kernel.resolve(expected.name, { fresh: true });
    ev.pinnedBlock = res.block ? Number(BigInt(res.block)) : null;
    if (res.stores) {
      const [reg, bind] = res.stores.stores;
      ev.implementations.registry = reg ? { proxy: reg.address, observed: reg.impl, accepted: reg.expected, ok: reg.ok } : null;
      ev.implementations.binding = bind ? { proxy: bind.address, observed: bind.impl, accepted: bind.expected, ok: bind.ok } : null;
    }
    if (res.status === 'store-changed') return finish('INCONCLUSIVE', ['IMPLEMENTATION_CHANGED'], 'A TapeOut proxy implementation is not in the pinned list; reading refused.');
    ev.identity = {
      name: expected.name,
      container: res.container ?? '',
      circuits: res.circuits ?? '',
      tokenId: String(res.tokenId ?? ''),
      registry: cfg.registry,
      holder: res.holder ?? null,
      opened: res.opened ?? null,
      activated: res.status === 'ok',
      paidVia: res.paidVia ?? null,
      paidUntil: res.paidUntil !== undefined ? String(res.paidUntil) : null,
    };
    if (res.status === 'not-opened') return finish('INCONCLUSIVE', ['NOT_OPENED']);
    if (res.status === 'unpaid') return finish('INCONCLUSIVE', ['NOT_ACTIVATED']);
    if (res.status !== 'ok') return finish('INCONCLUSIVE', ['IDENTITY_MISMATCH'], `Chain reports status "${res.status}" for ${expected.name}.`);
    const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();
    if (!same(res.container, expected.container) || !same(res.circuits, expected.circuits) || String(res.tokenId) !== expected.tokenId || res.chainId !== cfg.chainId) {
      return finish('INCONCLUSIVE', ['IDENTITY_MISMATCH'], 'The container, circuit or token on chain is not the one this release names.');
    }

    // factory implementation drift is recorded, not silently ignored (DECISIONS D-005)
    try {
      const fo = await kernel.rpc.storageAt(cfg.factory, IMPL_SLOT, res.block);
      const observed = fo?.ok ? '0x' + String(fo.value).slice(-40).toLowerCase() : null;
      ev.implementations.factory = { observed, upstreamPinned: cfg.upstreamFactoryImpl.toLowerCase(), drift: observed !== null && observed !== cfg.upstreamFactoryImpl.toLowerCase() };
    } catch {
      ev.implementations.factory = null;
    }

    // 4. read the file list and every file's bytes at the same pinned block
    const man = await kernel.manifest(res);
    ev.observedPaths = [...man.paths];
    const site = await kernel.openSite(res);
    await site.prefetch(man.paths);
    const observed: ObservedFile[] = [];
    const bytesByPath = new Map<string, Uint8Array>();
    for (const p of man.paths) {
      const info = await site.info(p);
      let file = site.files.get(p) ?? null;
      if (!file) file = await kernel.getFile(res, man, p).catch(() => null);
      const declared = String(info.sha).toLowerCase();
      if (!file || !file.bytes || file.status === 'too-large') {
        observed.push({ path: p, declaredSize: info.size, declaredSha256: declared, chunkCount: info.chunkCount, read: null, readStatus: file?.status === 'too-large' ? 'too-large' : 'error' });
        continue;
      }
      const bytes: Uint8Array = file.bytes;
      bytesByPath.set(p, bytes);
      const ownSha = await sha256Prefixed(bytes); // our own recompute, not the kernel's
      const zero = declared === '0x' + '0'.repeat(64);
      const consistent = bytes.length === info.size && ownSha === declared;
      observed.push({
        path: p,
        declaredSize: info.size,
        declaredSha256: declared,
        chunkCount: info.chunkCount,
        read: { size: bytes.length, sha256: ownSha },
        readStatus: zero ? 'no-hash' : consistent ? 'ok' : 'incomplete',
      });
    }
    ev.safeBlock = await readSafeBlock(urls, f, nodeTimeout);
    ev.finality = ev.pinnedBlock === null || ev.safeBlock === null ? 'unknown' : ev.pinnedBlock <= ev.safeBlock ? 'safe' : 'unconfirmed';

    // 5. optional second read path (single node, viem eth_call) at the SAME block
    if (opts.crossCheck) {
      ev.crossCheck.performed = true;
      try {
        const cc = await opts.crossCheck({ block: BigInt(res.block), registry: cfg.registry, container: res.container as Address, paths: man.paths });
        const ccMap = new Map(cc.map((c) => [c.path, c]));
        const bad = observed.filter((o) => {
          const c = ccMap.get(o.path);
          return !c || c.size !== o.declaredSize || c.sha256.toLowerCase() !== o.declaredSha256 || c.chunkCount !== o.chunkCount;
        });
        ev.crossCheck.agrees = bad.length === 0;
        if (bad.length) {
          ev.crossCheck.detail = `Cross-check disagrees for: ${bad
            .map((b) => b.path)
            .slice(0, 5)
            .join(', ')}`;
          return finish('INCONCLUSIVE', ['RPC_DISAGREEMENT'], ev.crossCheck.detail);
        }
      } catch (e) {
        ev.crossCheck.agrees = null;
        ev.crossCheck.detail = `Cross-check failed: ${(e as Error).message}`;
        return finish('INCONCLUSIVE', ['RPC_UNAVAILABLE'], ev.crossCheck.detail);
      }
    }

    // 6. the manifest document on chain
    const docBytes = bytesByPath.get(MANIFEST_PATH);
    const docObs = observed.find((o) => o.path === MANIFEST_PATH);
    let manifest: Manifest | null = null;
    if (docBytes && docObs?.readStatus === 'ok') {
      const digest = 'sha256:' + (await sha256Hex(docBytes));
      ev.manifest.observedDigest = digest;
      ev.manifest.digestMatches = digest === expected.manifestDigest;
      if (!ev.manifest.digestMatches) return finish('DIFFERENT', ['MANIFEST_DIGEST_MISMATCH'], 'The manifest stored on chain does not hash to the approved manifest digest.');
      const parsed = parseManifestBytes(docBytes);
      if (!parsed.ok) return finish('INCONCLUSIVE', ['MANIFEST_UNREADABLE'], `Manifest on chain ${parsed.reason}.`);
      manifest = parsed.manifest;
      ev.manifestFromChain = manifest;
      if (expected.manifest && JSON.stringify(sortKeys(expected.manifest)) !== JSON.stringify(sortKeys(manifest)))
        return finish('DIFFERENT', ['MANIFEST_DIGEST_MISMATCH'], 'Manifest on chain differs from the manifest held by the operator.');
      if (manifest.chainId !== cfg.chainId) return finish('INCONCLUSIVE', ['WRONG_CHAIN'], 'Manifest names a different chain.');
    } else if (expected.manifest) {
      manifest = expected.manifest; // operator side can still report per-file results, capped at PARTIAL below
    } else {
      return finish('INCONCLUSIVE', ['MANIFEST_UNREADABLE'], 'The release manifest is missing or incomplete on chain.');
    }

    // 7. compare against the manifest
    const cmp = compareToManifest(manifest, { listedPaths: man.paths, files: observed, truncated: !!man.truncated });
    ev.compare = cmp;
    ev.manifest.fallbackPath = { expected: manifest.fallbackPath, observed: man.fallback || null, matches: (manifest.fallbackPath ?? '') === (man.fallback || '') };
    let verdict: OverallResult = cmp.verdict;
    if (verdict === 'MATCH' && !ev.manifest.fallbackPath.matches) {
      verdict = 'DIFFERENT';
      ev.messages.push('The SPA fallback path on chain differs from the manifest.');
    }
    if (verdict === 'MATCH' && !(docObs?.readStatus === 'ok')) {
      verdict = 'PARTIAL';
      ev.reasons.push('MANIFEST_UNREADABLE');
    }
    if (verdict === 'MATCH' && !expectedOnchainPaths(manifest).every((p) => man.paths.includes(p))) verdict = 'PARTIAL';
    ev.messages.push(cmp.summary);
    if (verdict === 'MATCH' && opts.onVerifiedFile) {
      for (const mf of manifest.files) {
        const b = bytesByPath.get(mf.path);
        if (b) opts.onVerifiedFile(mf.path, b, mf.contentType);
      }
    }
    return finish(verdict);
  } catch (e) {
    const c = classifyReadError(e);
    return finish(c.result, [c.reason], c.message);
  }
}

async function readSafeBlock(urls: string[], f: typeof fetch, timeoutMs: number): Promise<number | null> {
  const values: number[] = [];
  await Promise.all(
    urls.map(async (u) => {
      try {
        const b = (await rpcCall(u, 'eth_getBlockByNumber', ['safe', false], f, timeoutMs)) as { number?: string } | null;
        if (b?.number) values.push(Number(BigInt(b.number)));
      } catch {
        /* node does not support the safe tag */
      }
    }),
  );
  return values.length === urls.length ? Math.min(...values) : null; // conservative: lowest safe block across all nodes
}

function sortKeys(v: unknown): unknown {
  if (Array.isArray(v)) return v.map(sortKeys);
  if (v && typeof v === 'object')
    return Object.fromEntries(
      Object.keys(v)
        .sort()
        .map((k) => [k, sortKeys((v as Record<string, unknown>)[k])]),
    );
  return v;
}

// minimal structural typing for the untyped kernel pieces we use
interface KernelLike {
  resolve(
    name: string,
    o?: { fresh?: boolean },
  ): Promise<{
    status: string;
    block: string;
    chainId: number;
    container: string;
    circuits: string;
    tokenId: bigint | string;
    holder?: string;
    opened?: boolean;
    paidVia?: string | null;
    paidUntil?: bigint | number;
    stores?: { stores: Array<{ address: string; impl: string | null; expected: string[]; ok: boolean }> };
  }>;
  manifest(res: unknown): Promise<{ registry: string; paths: string[]; fallback: string; truncated: boolean }>;
  openSite(
    res: unknown,
  ): Promise<{ prefetch(paths: string[]): Promise<unknown>; info(p: string): Promise<{ size: number; sha: string; chunkCount: number }>; files: Map<string, { bytes: Uint8Array; status: string }> }>;
  getFile(res: unknown, man: unknown, p: string): Promise<{ bytes: Uint8Array; status: string } | null>;
  rpc: { storageAt(addr: string, slot: string, block: string): Promise<{ ok: boolean; value?: string } | undefined> };
}
