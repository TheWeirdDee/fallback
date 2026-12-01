// Publication planning (PRD 5.3). The plan is pure data: an ordered list of transactions the OPERATOR'S WALLET signs.
// Fallback never holds a private key. Order matters: files first, manifest document LAST, so the manifest's presence on
// chain signals "all files were written". The same plan is used to resume an interrupted publication.
import { encodeFunctionData, toHex } from 'viem';
import { comparePaths, MANIFEST_CONTENT_TYPE, MANIFEST_PATH, manifestCanonicalBytes, sha256Prefixed, type Manifest } from '@fallback/core';
import { CHUNK_MAX, MAX_CHUNKS, registryAbi } from './abi.ts';
import type { Address, Hex } from './config.ts';

export interface PublishFile {
  path: string;
  bytes: Uint8Array;
  contentType: string;
  sha256: string;
}
export type TxKind = 'putFile' | 'appendChunk' | 'setFallback' | 'removeFile';
export interface PlanTx {
  id: string;
  kind: TxKind;
  label: string;
  path: string;
  chunkIndex?: number;
  chunkTotal?: number;
  to: Address;
  data: Hex;
  value: '0';
  payloadBytes: number;
  estGas: number;
}
export interface PublicationPlan {
  schema: 'fallback.publication-plan/1';
  chainId: number;
  registry: Address;
  container: Address;
  txs: PlanTx[];
  files: Array<{ path: string; size: number; sha256: string; chunks: number }>;
  totals: { txCount: number; payloadBytes: number; estGas: number };
  gasModel: string;
}

export const GAS_MODEL =
  'Estimate from observed fork runs: putFile ≈ 290,000 + 217/byte, appendChunk ≈ 165,000 + 217/byte, small admin calls ≈ 120,000. Real gas may differ; actual receipts are recorded.';
const estPut = (n: number) => Math.ceil((290_000 + 217 * n) * 1.05);
const estAppend = (n: number) => Math.ceil((165_000 + 217 * n) * 1.05);

export function chunkBytes(bytes: Uint8Array): Uint8Array[] {
  const out: Uint8Array[] = [];
  for (let o = 0; o < bytes.length; o += CHUNK_MAX) out.push(bytes.subarray(o, o + CHUNK_MAX));
  return out;
}

export async function manifestDocument(manifest: Manifest): Promise<PublishFile> {
  const bytes = manifestCanonicalBytes(manifest);
  return { path: MANIFEST_PATH, bytes, contentType: MANIFEST_CONTENT_TYPE, sha256: await sha256Prefixed(bytes) };
}

export interface PlanInput {
  chainId: number;
  registry: Address;
  container: Address;
  files: PublishFile[];
  manifest: Manifest;
  /** paths present on chain that must be deleted (container reuse). Never includes files in `files`. */
  removePaths?: string[];
}

export async function buildPublicationPlan(input: PlanInput): Promise<PublicationPlan> {
  const doc = await manifestDocument(input.manifest);
  const sorted = [...input.files].sort((a, b) => comparePaths(a.path, b.path));
  const ordered = [...sorted, doc]; // manifest last
  const txs: PlanTx[] = [];
  const fileInfo: PublicationPlan['files'] = [];
  for (const f of ordered) {
    if (f.bytes.length === 0) throw new Error(`"${f.path}" is empty; empty files cannot exist on chain`);
    const chunks = chunkBytes(f.bytes);
    if (chunks.length > MAX_CHUNKS) throw new Error(`"${f.path}" needs ${chunks.length} chunks; the registry maximum is ${MAX_CHUNKS}`);
    fileInfo.push({ path: f.path, size: f.bytes.length, sha256: f.sha256, chunks: chunks.length });
    chunks.forEach((c, i) => {
      const first = i === 0;
      txs.push({
        id: `${first ? 'put' : 'app'}:${f.path}:${i}`,
        kind: first ? 'putFile' : 'appendChunk',
        label: first
          ? `Write ${f.path} (${f.bytes.length.toLocaleString('en-US')} bytes${chunks.length > 1 ? `, chunk 1 of ${chunks.length}` : ''})`
          : `Append chunk ${i + 1} of ${chunks.length} of ${f.path}`,
        path: f.path,
        chunkIndex: i,
        chunkTotal: chunks.length,
        to: input.registry,
        value: '0',
        payloadBytes: c.length,
        estGas: first ? estPut(c.length) : estAppend(c.length),
        data: first
          ? encodeFunctionData({ abi: registryAbi, functionName: 'putFile', args: [input.container, f.path, f.contentType, f.sha256 as Hex, toHex(c)] })
          : encodeFunctionData({ abi: registryAbi, functionName: 'appendChunk', args: [input.container, f.path, BigInt(i), toHex(c)] }),
      });
    });
  }
  // admin calls go BEFORE the manifest document so the manifest remains the last write
  const fb = input.manifest.fallbackPath;
  const admin: PlanTx[] = [];
  if (fb)
    admin.push({
      id: `fallback:${fb}`,
      kind: 'setFallback',
      label: `Set single-page fallback to ${fb}`,
      path: fb,
      to: input.registry,
      value: '0',
      payloadBytes: 0,
      estGas: 120_000,
      data: encodeFunctionData({ abi: registryAbi, functionName: 'setFallback', args: [input.container, fb] }),
    });
  for (const p of [...(input.removePaths ?? [])].sort(comparePaths)) {
    if (sorted.some((f) => f.path === p) || p === MANIFEST_PATH) continue;
    admin.push({
      id: `rm:${p}`,
      kind: 'removeFile',
      label: `Remove stale file ${p}`,
      path: p,
      to: input.registry,
      value: '0',
      payloadBytes: 0,
      estGas: 150_000,
      data: encodeFunctionData({ abi: registryAbi, functionName: 'removeFile', args: [input.container, p] }),
    });
  }
  const manifestStart = txs.findIndex((t) => t.path === MANIFEST_PATH);
  txs.splice(manifestStart, 0, ...admin);
  return {
    schema: 'fallback.publication-plan/1',
    chainId: input.chainId,
    registry: input.registry,
    container: input.container,
    txs,
    files: fileInfo,
    totals: { txCount: txs.length, payloadBytes: txs.reduce((s, t) => s + t.payloadBytes, 0), estGas: txs.reduce((s, t) => s + t.estGas, 0) },
    gasModel: GAS_MODEL,
  };
}

export interface ChainFileState {
  size: number;
  sha256: string;
  chunkCount: number;
}

/** Resume support: drop transactions whose effect is already on chain, continue partial uploads, restart mismatched files. */
export function remainingTransactions(plan: PublicationPlan, chain: Map<string, ChainFileState>, onChainFallback: string | null, expectedFallback: string | null): PlanTx[] {
  const fileByPath = new Map(plan.files.map((f) => [f.path, f]));
  const out: PlanTx[] = [];
  for (const tx of plan.txs) {
    if (tx.kind === 'setFallback') {
      if (onChainFallback !== expectedFallback) out.push(tx);
      continue;
    }
    if (tx.kind === 'removeFile') {
      if (chain.has(tx.path)) out.push(tx);
      continue;
    }
    const f = fileByPath.get(tx.path)!;
    const have = chain.get(tx.path);
    if (have && have.sha256 === f.sha256 && have.size === f.size && have.chunkCount === f.chunks) continue; // complete
    const resumable = have && have.sha256 === f.sha256 && have.chunkCount > 0 && have.chunkCount < f.chunks && have.size === have.chunkCount * CHUNK_MAX;
    if (resumable) {
      if ((tx.chunkIndex ?? 0) >= have!.chunkCount) out.push(tx);
      continue;
    }
    out.push(tx); // absent or different: full rewrite (putFile replaces)
  }
  return out;
}
