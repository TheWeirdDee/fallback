// eslint-disable-next-line @typescript-eslint/triple-slash-reference -- ambient typings for the vendored, untyped kernel subpaths
/// <reference path="./kernel-shims.d.ts" />
// Network configuration for Fallback. Mainnet values come from the pinned TapeKit kernel (XLAYER_MAINNET) and were
// re-verified live (evidence/chain). The BNB constants in TapeKit SPEC v0.2 are never used. "fork" is a LOCAL test
// environment (anvil forked from X Layer): it reuses the same contract addresses because a fork has the same state,
// but every result produced there is labelled `environment: 'fork'` and can never satisfy a mainnet check.
import { XLAYER_MAINNET } from '@tapekit/kernel/config';

export type Environment = 'mainnet' | 'fork';
export type Hex = `0x${string}`;
export type Address = `0x${string}`;

export interface ChainConfig {
  environment: Environment;
  chainId: 196;
  name: string;
  area: 2;
  /** node URLs used for reads. Distinct hostnames count as distinct operators unless `operators` overrides. */
  rpcs: string[];
  operators?: Record<string, string>;
  factory: Address;
  opener: Address;
  registry: Address;
  binding: Address;
  /** proxy -> accepted implementations (lowercase). Anything else => IMPLEMENTATION_CHANGED (fail closed). */
  expectedImpl: Record<string, string[]>;
  /** upstream-pinned factory implementation, kept to flag drift (not used to refuse site reads; D-005) */
  upstreamFactoryImpl: Address;
  currency: 'OKB';
  /** kernel Network object adjusted with this config's rpc list */
  kernelNetwork: Record<string, unknown>;
}

export const MAINNET_RPCS: readonly string[] = ['https://rpc.xlayer.tech', 'https://xlayer.drpc.org'];
export const KERNEL_PIN = '37c617e7e332787c8a32a81e4d7d05a28a06c156';
export const IMPL_SLOT: Hex = '0x360894a13ba1a3210667c828492db98dca3e2076cc3735a920a3ca505d382bbc';
const N = XLAYER_MAINNET as unknown as {
  factory: Address;
  opener: Address;
  registries: Address[];
  binding: Address;
  expectedImpl: Record<string, string[]>;
  factorySeal: { implementation: Address };
};

export function chainConfig(env: Environment, rpcs?: string[]): ChainConfig {
  const list = rpcs && rpcs.length ? rpcs : env === 'mainnet' ? [...MAINNET_RPCS] : ['http://127.0.0.1:8545', 'http://localhost:8545'];
  const base: ChainConfig = {
    environment: env,
    chainId: 196,
    name: env === 'mainnet' ? 'X Layer' : 'X Layer (local fork, test only)',
    area: 2,
    rpcs: list,
    factory: N.factory,
    opener: N.opener,
    registry: N.registries[0]!,
    binding: N.binding,
    expectedImpl: Object.fromEntries(Object.entries(N.expectedImpl).map(([k, v]) => [k.toLowerCase(), v.map((x) => x.toLowerCase())])),
    upstreamFactoryImpl: N.factorySeal.implementation,
    currency: 'OKB',
    kernelNetwork: {},
  };
  base.kernelNetwork = { ...(XLAYER_MAINNET as object), rpcs: list, rpcLimits: {} };
  return base;
}

/** Reads FALLBACK_CHAIN_ENV / FALLBACK_RPC_URLS (comma separated). Default is the safe, labelled fork environment only when requested. */
export function chainConfigFromEnv(env: Record<string, string | undefined>): ChainConfig {
  const e = (env.FALLBACK_CHAIN_ENV ?? 'mainnet') as Environment;
  if (e !== 'mainnet' && e !== 'fork') throw new Error(`FALLBACK_CHAIN_ENV must be "mainnet" or "fork", got "${e}"`);
  const urls = env.FALLBACK_RPC_URLS?.split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  if (e === 'mainnet' && urls && urls.some((u) => /^https?:\/\/(127\.0\.0\.1|localhost)/i.test(u))) throw new Error('Refusing mainnet environment with a localhost RPC.');
  return chainConfig(e, urls);
}

/** Human-facing label that must appear next to any evidence/UI derived from this config. */
export const environmentLabel = (e: Environment): string => (e === 'mainnet' ? 'X Layer mainnet' : 'Fork test environment · not X Layer mainnet');
