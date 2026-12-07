// Integration harness: a local anvil fork of X Layer mainnet (chain id 196). TEST ENVIRONMENT ONLY.
// Uses throwaway keys funded with anvil_setBalance. Never touches mainnet state: forks are local.
import { spawn, type ChildProcess } from 'node:child_process';
import { once } from 'node:events';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { createPublicClient, createWalletClient, defineChain, http, parseEventLogs, toHex, type PublicClient, type WalletClient } from 'viem';
import { generatePrivateKey, privateKeyToAccount } from 'viem/accounts';
import {
  bindingAbi,
  circuitsAbi,
  factoryAbi,
  openerAbi,
  transistorsAbi,
  chainConfig,
  type Address,
  type ChainConfig,
  buildPublicationPlan,
  type PublicationPlan,
  type PublishFile,
  type PlanTx,
} from '@fallback/chain';
import { buildManifest, validateFiles, manifestDigest, releaseDigest, type Manifest, type RawFile } from '@fallback/core';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { relative, resolve, sep } from 'node:path';

export const FORK_PORT = Number(process.env.FORK_PORT ?? 8545);
export const FORK_URL = `http://127.0.0.1:${FORK_PORT}`;
const UPSTREAM = process.env.FORK_UPSTREAM ?? 'https://rpc.xlayer.tech';
/**
 * Forks start from a RECORDED X Layer block, not "latest", so a passing run is a reproducible snapshot (audit 2026-12-01).
 * Keep in step with tests/e2e/run-stack.mjs. Bump periodically: an old block makes anvil fetch deep historical state,
 * which is slow and can crash the fork mid-run (ECONNREFUSED) — 2026-12-07 moved it from 77,353,000 to 77,890,000.
 */
export const FORK_BLOCK = Number(process.env.FORK_BLOCK ?? 77_890_000);

const chain = defineChain({ id: 196, name: 'X Layer (local fork)', nativeCurrency: { name: 'OKB', symbol: 'OKB', decimals: 18 }, rpcUrls: { default: { http: [FORK_URL] } } });

async function chainIdOf(url: string): Promise<number | null> {
  try {
    const r = await fetch(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'eth_chainId', params: [] }),
      signal: AbortSignal.timeout(3000),
    });
    return Number(BigInt(((await r.json()) as { result: string }).result));
  } catch {
    return null;
  }
}

/** Opt-in setup timings (DEBUG_FORK=1): shows which step is slow when the fork's upstream is slow or unreachable. */
const t0 = Date.now();
const trace = (step: string) => {
  if (process.env.DEBUG_FORK) console.log(`[fork +${((Date.now() - t0) / 1000).toFixed(1)}s] ${step}`);
};
/** Reuse a running fork on FORK_PORT, otherwise start anvil. Returns a stop function (no-op when reused). */
export async function ensureFork(): Promise<() => Promise<void>> {
  if ((await chainIdOf(FORK_URL)) === 196) return async () => {};
  const bin = process.env.ANVIL_BIN ?? join(homedir(), '.foundry', 'bin', process.platform === 'win32' ? 'anvil.exe' : 'anvil');
  const spawned: ChildProcess = spawn(
    bin,
    [
      '--fork-url',
      UPSTREAM,
      '--fork-block-number',
      String(FORK_BLOCK),
      '--chain-id',
      '196',
      '--port',
      String(FORK_PORT),
      '--auto-impersonate',
      '--silent',
      '--retries',
      '20',
      '--fork-retry-backoff',
      '1500',
      '--timeout',
      '60000',
    ],
    { stdio: 'ignore' },
  );
  for (let i = 0; i < 90; i++) {
    if ((await chainIdOf(FORK_URL)) === 196) break;
    await new Promise((r) => setTimeout(r, 1000));
  }
  if ((await chainIdOf(FORK_URL)) !== 196) throw new Error('anvil fork did not start (is Foundry installed? set ANVIL_BIN)');
  trace('anvil fork answering');
  return async () => {
    if (spawned.exitCode !== null || spawned.signalCode !== null) return;
    const exited = once(spawned, 'exit');
    spawned.kill();
    await exited;
  };
}

export function forkConfig(rpcs: string[] = [FORK_URL, FORK_URL.replace('127.0.0.1', 'localhost')]): ChainConfig {
  return chainConfig('fork', rpcs);
}

export interface Provisioned {
  cfg: ChainConfig;
  pub: PublicClient;
  wallet: WalletClient;
  account: ReturnType<typeof privateKeyToAccount>;
  name: string;
  container: Address;
  circuits: Address;
  tokenId: bigint;
  cpuNumber: bigint;
}

export function clients(account = privateKeyToAccount(generatePrivateKey())) {
  const pub = createPublicClient({ chain, transport: http(FORK_URL) }) as PublicClient;
  const wallet = createWalletClient({ account, chain, transport: http(FORK_URL) });
  return { pub, wallet, account };
}

export async function mine(pub: PublicClient, blocks = 4) {
  // raw fetch: viem's default 10s timeout is too short when anvil has to fetch remote state for the first block
  await fetch(FORK_URL, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'anvil_mine', params: [toHex(blocks)] }),
    signal: AbortSignal.timeout(120_000),
  });
  void pub;
}

/** Mint -> tape out -> open -> activate: the realistic human path on an existing CPU. */
export async function provisionContainer(): Promise<Provisioned> {
  const cfg = forkConfig();
  const { pub, wallet, account } = clients();
  await pub.request({ method: 'anvil_setBalance' as never, params: [account.address, toHex(10n ** 18n)] as never });
  const send = async (req: Parameters<WalletClient['writeContract']>[0]) => {
    const hash = await wallet.writeContract(req);
    const r = await pub.waitForTransactionReceipt({ hash });
    if (r.status !== 'success') throw new Error('provision tx reverted ' + hash);
    return r;
  };
  let cpu = 0n;
  let circuits!: Address;
  let transistors!: Address;
  for (; ; cpu++) {
    circuits = (await pub.readContract({ address: cfg.factory, abi: factoryAbi, functionName: 'cpuAt', args: [cpu] })) as Address;
    transistors = (await pub.readContract({ address: circuits, abi: circuitsAbi, functionName: 'transistors' })) as Address;
    const [cap, minted] = (await Promise.all([
      pub.readContract({ address: transistors, abi: transistorsAbi, functionName: 'supplyCap' }),
      pub.readContract({ address: transistors, abi: transistorsAbi, functionName: 'minted' }),
    ])) as [bigint, bigint];
    trace(`cpu ${cpu}: minted ${minted}/${cap}`);
    if (minted < cap) break;
    if (cpu > 60n) throw new Error('no CPU with capacity');
  }
  const [mp, pf, tf, of] = (await Promise.all([
    pub.readContract({ address: transistors, abi: transistorsAbi, functionName: 'mintPrice' }),
    pub.readContract({ address: transistors, abi: transistorsAbi, functionName: 'protocolFee' }),
    pub.readContract({ address: circuits, abi: circuitsAbi, functionName: 'TAPEOUT_FEE' }),
    pub.readContract({ address: cfg.opener, abi: openerAbi, functionName: 'FEE' }),
  ])) as [bigint, bigint, bigint, bigint];
  trace('fees read');
  await send({ address: transistors, abi: transistorsAbi, functionName: 'mint', args: [0n, 1n], value: mp + pf } as never);
  trace('minted');
  const r = await send({ address: circuits, abi: circuitsAbi, functionName: 'tapeout', args: ['0x00000002000003', 2, 1], value: tf } as never);
  const tokenId = parseEventLogs({ abi: circuitsAbi, logs: r.logs, eventName: 'TapedOut' })[0]!.args.circuitId;
  trace('taped out');
  await send({ address: cfg.opener, abi: openerAbi, functionName: 'open', args: [circuits, tokenId], value: of } as never);
  const container = (await pub.readContract({ address: cfg.opener, abi: openerAbi, functionName: 'accountOf', args: [circuits, tokenId] })) as Address;
  const name = `${tokenId}.2.${cpu}.tape`;
  const fee = (await pub.readContract({ address: cfg.binding, abi: bindingAbi, functionName: 'monthlyFee' })) as bigint;
  await send({ address: cfg.binding, abi: bindingAbi, functionName: 'bind', args: [name, container, 1n], value: fee } as never);
  trace('opened and bound');
  return { cfg, pub, wallet, account, name, container, circuits, tokenId, cpuNumber: cpu };
}

/** Sends a plan's transactions in order with the owner key, waiting for each receipt. */
export async function executePlan(p: Provisioned, txs: PlanTx[]) {
  const receipts = [];
  for (const tx of txs) {
    const hash = await p.wallet.sendTransaction({ to: tx.to, data: tx.data, value: BigInt(tx.value), gas: BigInt(tx.estGas) * 2n, chain, account: p.account });
    const r = await p.pub.waitForTransactionReceipt({ hash });
    if (r.status !== 'success') throw new Error(`plan tx reverted: ${tx.label} ${hash}`);
    receipts.push({ id: tx.id, hash, block: r.blockNumber, gasUsed: r.gasUsed });
  }
  return receipts;
}

export function readDirFiles(dir: string): RawFile[] {
  const walk = (d: string): string[] =>
    readdirSync(d).flatMap((n) => {
      const f = resolve(d, n);
      return statSync(f).isDirectory() ? walk(f) : [f];
    });
  return walk(dir).map((f) => ({ path: relative(dir, f).split(sep).join('/'), bytes: new Uint8Array(readFileSync(f)) }));
}

export interface BuiltRelease {
  files: PublishFile[];
  manifest: Manifest;
  digest: string;
  plan: PublicationPlan;
  releaseId: string;
}
export async function buildRelease(p: Provisioned, dir = 'tests/fixtures/sites/harbor-demo', version = '1.0.0', mutate?: (f: RawFile[]) => RawFile[]): Promise<BuiltRelease> {
  let raw = readDirFiles(resolve(process.cwd(), dir));
  if (mutate) raw = mutate(raw);
  const report = await validateFiles(raw);
  if (!report.ok) throw new Error('fixture failed validation: ' + JSON.stringify(report.files.filter((f) => f.status === 'rejected')));
  const manifest = buildManifest({ report, chainId: 196, appVersion: version, sourceCommit: null });
  const digest = await manifestDigest(manifest);
  const files: PublishFile[] = report.accepted.map((a) => ({ path: a.path, bytes: a.bytes, contentType: a.contentType, sha256: a.sha256 }));
  const plan = await buildPublicationPlan({ chainId: 196, registry: p.cfg.registry, container: p.container, files, manifest });
  const { releaseId } = await releaseDigest({ chainId: 196, registry: p.cfg.registry, container: p.container, circuits: p.circuits, tokenId: p.tokenId.toString(), manifestDigest: digest });
  return { files, manifest, digest, plan, releaseId };
}
