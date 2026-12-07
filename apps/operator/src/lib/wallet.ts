'use client';
// Browser wallet access (EIP-1193). Exists ONLY in the operator app: the recovery app has no wallet code at all.
// The wallet signs; this code never sees a private key, and the server never receives one.

export interface Eip1193 {
  request(args: { method: string; params?: unknown[] }): Promise<unknown>;
}
declare global {
  interface Window {
    ethereum?: Eip1193;
  }
}

export class WalletError extends Error {
  readonly kind: 'NO_WALLET' | 'REJECTED' | 'WRONG_CHAIN' | 'FAILED';
  constructor(kind: 'NO_WALLET' | 'REJECTED' | 'WRONG_CHAIN' | 'FAILED', message: string) {
    super(message);
    this.name = 'WalletError';
    this.kind = kind;
  }
}

export const X_LAYER_CHAIN_ID = 196;
const X_LAYER_CHAIN_HEX = '0x' + X_LAYER_CHAIN_ID.toString(16);
/** EIP-3085 parameters so the wallet can add X Layer when it is not already in the wallet's network list. */
const X_LAYER_NETWORK = {
  chainId: X_LAYER_CHAIN_HEX,
  chainName: 'X Layer',
  nativeCurrency: { name: 'OKB', symbol: 'OKB', decimals: 18 },
  rpcUrls: ['https://rpc.xlayer.tech'],
  blockExplorerUrls: ['https://www.oklink.com/x-layer'],
};

export function provider(): Eip1193 {
  const p = typeof window === 'undefined' ? undefined : window.ethereum;
  if (!p) throw new WalletError('NO_WALLET', 'No browser wallet was found. Install or unlock a wallet extension (for example one that supports X Layer) and reload.');
  return p;
}

function normalize(e: unknown): WalletError {
  const err = e as { code?: number; message?: string };
  if (err?.code === 4001) return new WalletError('REJECTED', 'You declined the request in your wallet. Nothing was sent.');
  return new WalletError('FAILED', err?.message ?? 'The wallet reported an error.');
}

export async function connect(): Promise<{ address: `0x${string}`; chainId: number }> {
  const p = provider();
  try {
    const accounts = (await p.request({ method: 'eth_requestAccounts' })) as string[];
    const chainId = Number(BigInt((await p.request({ method: 'eth_chainId' })) as string));
    if (!accounts[0]) throw new WalletError('FAILED', 'The wallet returned no account.');
    await ensureXLayer();
    return { address: accounts[0] as `0x${string}`, chainId };
  } catch (e) {
    throw e instanceof WalletError ? e : normalize(e);
  }
}

export async function ensureXLayer(): Promise<void> {
  const p = provider();
  const id = Number(BigInt((await p.request({ method: 'eth_chainId' })) as string));
  if (id === X_LAYER_CHAIN_ID) return;
  try {
    await p.request({ method: 'wallet_switchEthereumChain', params: [{ chainId: X_LAYER_CHAIN_HEX }] });
  } catch (e) {
    const code = (e as { code?: number }).code;
    // The wallet does not know X Layer yet (EIP-3085 "unrecognized chain"): add it, then the wallet switches to it.
    if (code === 4902) {
      try {
        await p.request({ method: 'wallet_addEthereumChain', params: [X_LAYER_NETWORK] });
      } catch (addErr) {
        void addErr;
        throw new WalletError('WRONG_CHAIN', `Add X Layer (chain ${X_LAYER_CHAIN_ID}, RPC https://rpc.xlayer.tech) to your wallet, then try again.`);
      }
      return;
    }
    if (code === 4001) {
      throw new WalletError('WRONG_CHAIN', `Your wallet is on chain ${id}. Approve the switch to X Layer (chain ${X_LAYER_CHAIN_ID}) to continue.`);
    }
    throw new WalletError('WRONG_CHAIN', `Your wallet is on chain ${id}. Switch it to X Layer (chain ${X_LAYER_CHAIN_ID}) and try again.`);
  }
}

export async function personalSign(message: string, address: string): Promise<`0x${string}`> {
  const p = provider();
  const hex = '0x' + Array.from(new TextEncoder().encode(message), (b) => b.toString(16).padStart(2, '0')).join('');
  try {
    return (await p.request({ method: 'personal_sign', params: [hex, address] })) as `0x${string}`;
  } catch (e) {
    throw normalize(e);
  }
}

export async function sendTx(tx: { from: string; to: string; data: string; value?: string }): Promise<`0x${string}`> {
  const p = provider();
  await ensureXLayer();
  const value = BigInt(tx.value ?? '0');
  try {
    return (await p.request({ method: 'eth_sendTransaction', params: [{ from: tx.from, to: tx.to, data: tx.data, value: '0x' + value.toString(16) }] })) as `0x${string}`;
  } catch (e) {
    throw normalize(e);
  }
}

/** Polls the wallet's own node for the receipt. Returns the status; callers still rely on the server's chain observation for truth. */
export async function waitForReceipt(hash: string, timeoutMs = 120_000, signal?: AbortSignal): Promise<'success' | 'reverted' | 'timeout' | 'cancelled'> {
  const p = provider();
  const end = Date.now() + timeoutMs;
  while (Date.now() < end) {
    if (signal?.aborted) return 'cancelled';
    const r = (await p.request({ method: 'eth_getTransactionReceipt', params: [hash] }).catch(() => null)) as { status?: string } | null;
    if (r) return r.status === '0x1' ? 'success' : 'reverted';
    await new Promise((res) => setTimeout(res, 1200));
  }
  return 'timeout';
}
