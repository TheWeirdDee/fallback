// Node-side chain access for E2E (fork only): acquiring a circuit, tampering with the registry as the owner, proxy modes.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createPublicClient, createWalletClient, defineChain, http, parseEventLogs, toHex, type Hex } from 'viem';
import { privateKeyToAccount } from 'viem/accounts';
import { circuitsAbi, factoryAbi, registryAbi, transistorsAbi, chainConfig } from '@fallback/chain';
import { sha256Prefixed } from '@fallback/core';

export const FORK = 'http://127.0.0.1:8545';
export const PROXY_A = 'http://127.0.0.1:8551';
export const PROXY_B = 'http://localhost:8552';
export const OPERATOR_ORIGIN = 'http://operator.localhost:3000';
export const RECOVERY_ORIGIN = 'http://recovery.localhost:3100';

const chain = defineChain({ id: 196, name: 'fork', nativeCurrency: { name: 'OKB', symbol: 'OKB', decimals: 18 }, rpcUrls: { default: { http: [FORK] } } });
export const cfg = chainConfig('fork');

export function loadWallet() {
  const w = JSON.parse(readFileSync(join(process.cwd(), '.data', 'e2e', 'wallet.json'), 'utf8')) as { privateKey: Hex; address: `0x${string}` };
  return { ...w, account: privateKeyToAccount(w.privateKey) };
}
// 180 s: a fork write that touches state not yet fetched from the upstream node (with anvil's retries) can exceed a minute
export const pub = createPublicClient({ chain, transport: http(FORK, { timeout: 180_000 }) });
export function walletClient() {
  return createWalletClient({ account: loadWallet().account, chain, transport: http(FORK, { timeout: 180_000 }) });
}

export async function setProxy(which: 'A' | 'B', mode: Record<string, unknown>) {
  const r = await fetch((which === 'A' ? PROXY_A : PROXY_B) + '/__mode', { method: 'POST', body: JSON.stringify(mode) });
  if (!r.ok) throw new Error('could not set proxy mode');
}
export const resetProxies = async () => {
  await setProxy('A', { kind: 'pass' });
  await setProxy('B', { kind: 'pass' });
};

/** Mint a transistor and tape out a circuit on an existing processor with capacity. Returns the circuit name. The container is NOT opened: the UI does that. */
export async function acquireCircuit(): Promise<{ name: string; tokenId: bigint; cpu: bigint; circuits: `0x${string}` }> {
  const wc = walletClient();
  const send = async (req: Record<string, unknown>) => {
    const h = await wc.writeContract(req as never);
    const r = await pub.waitForTransactionReceipt({ hash: h, timeout: 120_000 });
    if (r.status !== 'success') throw new Error('tx reverted');
    return r;
  };
  let cpu = 0n;
  let circuits!: `0x${string}`;
  let transistors!: `0x${string}`;
  for (; ; cpu++) {
    circuits = (await pub.readContract({ address: cfg.factory, abi: factoryAbi, functionName: 'cpuAt', args: [cpu] })) as `0x${string}`;
    transistors = (await pub.readContract({ address: circuits, abi: circuitsAbi, functionName: 'transistors' })) as `0x${string}`;
    const [cap, minted] = (await Promise.all([
      pub.readContract({ address: transistors, abi: transistorsAbi, functionName: 'supplyCap' }),
      pub.readContract({ address: transistors, abi: transistorsAbi, functionName: 'minted' }),
    ])) as [bigint, bigint];
    if (minted < cap) break;
  }
  const [mp, pf, tf] = (await Promise.all([
    pub.readContract({ address: transistors, abi: transistorsAbi, functionName: 'mintPrice' }),
    pub.readContract({ address: transistors, abi: transistorsAbi, functionName: 'protocolFee' }),
    pub.readContract({ address: circuits, abi: circuitsAbi, functionName: 'TAPEOUT_FEE' }),
  ])) as [bigint, bigint, bigint];
  await send({ address: transistors, abi: transistorsAbi, functionName: 'mint', args: [0n, 1n], value: mp + pf });
  const r = await send({ address: circuits, abi: circuitsAbi, functionName: 'tapeout', args: ['0x00000002000003', 2, 1], value: tf });
  const tokenId = parseEventLogs({ abi: circuitsAbi, logs: r.logs, eventName: 'TapedOut' })[0]!.args.circuitId;
  return { name: `${tokenId}.2.${cpu}.tape`, tokenId, cpu, circuits };
}

/** Owner-side registry writes used to simulate on-chain drift. */
export async function registryPut(container: `0x${string}`, path: string, bytes: Uint8Array, contentType: string) {
  const wc = walletClient();
  const h = await wc.writeContract({
    address: cfg.registry,
    abi: registryAbi,
    functionName: 'putFile',
    args: [container, path, contentType, (await sha256Prefixed(bytes)) as Hex, toHex(bytes)],
    gas: 8_000_000n,
  } as never);
  await pub.waitForTransactionReceipt({ hash: h, timeout: 120_000 });
}
export async function registryRemove(container: `0x${string}`, path: string) {
  const wc = walletClient();
  const h = await wc.writeContract({ address: cfg.registry, abi: registryAbi, functionName: 'removeFile', args: [container, path], gas: 2_000_000n } as never);
  await pub.waitForTransactionReceipt({ hash: h, timeout: 120_000 });
}
/** Wait until the chain has produced `n` more blocks so that latest-2 pinned reads see the last write. */
export async function settle(n = 4) {
  const start = await pub.getBlockNumber();
  const end = Date.now() + 60_000;
  while (Date.now() < end && (await pub.getBlockNumber()) < start + BigInt(n)) await new Promise((r) => setTimeout(r, 500));
}
