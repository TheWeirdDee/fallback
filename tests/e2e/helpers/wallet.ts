// TEST-ONLY wallet injected into the OPERATOR page. Signatures and transactions are REAL (viem + a throwaway key on the
// local fork); only the wallet's user interface is simulated. The recovery app never gets this: visitors have no wallet.
import type { Page } from '@playwright/test';
import { createPublicClient, createWalletClient, defineChain, http, type Hex } from 'viem';
import { privateKeyToAccount } from 'viem/accounts';
import { FORK, loadWallet } from './chain';

const chain = defineChain({ id: 196, name: 'fork', nativeCurrency: { name: 'OKB', symbol: 'OKB', decimals: 18 }, rpcUrls: { default: { http: [FORK] } } });

export interface TestWallet {
  rejectNext(): void;
  calls: Array<{ method: string }>;
  sentTxs: Hex[];
  address: `0x${string}`;
}

export async function installTestWallet(page: Page, key?: Hex): Promise<TestWallet> {
  const account = key ? privateKeyToAccount(key) : loadWallet().account;
  const pub = createPublicClient({ chain, transport: http(FORK, { timeout: 60_000 }) });
  const wc = createWalletClient({ account, chain, transport: http(FORK, { timeout: 60_000 }) });
  let reject = false;
  const state: TestWallet = {
    rejectNext() {
      reject = true;
    },
    calls: [],
    sentTxs: [],
    address: account.address,
  };
  await page.exposeFunction('__fbTestWallet', async (method: string, params: unknown[]) => {
    state.calls.push({ method });
    const needsApproval = method === 'personal_sign' || method === 'eth_sendTransaction';
    if (needsApproval && reject) {
      reject = false;
      return { __error: { code: 4001, message: 'User rejected the request.' } };
    }
    try {
      switch (method) {
        case 'eth_requestAccounts':
        case 'eth_accounts':
          return [account.address];
        case 'eth_chainId':
          return '0xc4';
        case 'wallet_switchEthereumChain':
          return null;
        case 'personal_sign':
          return await account.signMessage({ message: { raw: params[0] as Hex } });
        case 'eth_sendTransaction': {
          const tx = params[0] as { to: Hex; data: Hex; value?: Hex };
          const hash = await wc.sendTransaction({ to: tx.to, data: tx.data, value: tx.value ? BigInt(tx.value) : 0n });
          state.sentTxs.push(hash);
          return hash;
        }
        case 'eth_getTransactionReceipt': {
          const r = await pub.getTransactionReceipt({ hash: params[0] as Hex }).catch(() => null);
          return r ? { status: r.status === 'success' ? '0x1' : '0x0', blockNumber: '0x' + r.blockNumber.toString(16) } : null;
        }
        default:
          return { __error: { code: -32601, message: `unsupported in test wallet: ${method}` } };
      }
    } catch (e) {
      return { __error: { code: -32000, message: (e as Error).message.slice(0, 300) } };
    }
  });
  await page.addInitScript(() => {
    const call = (window as unknown as { __fbTestWallet: (m: string, p: unknown[]) => Promise<unknown> }).__fbTestWallet;
    (window as unknown as { ethereum: unknown }).ethereum = {
      isFallbackTestWallet: true,
      request: async ({ method, params }: { method: string; params?: unknown[] }) => {
        const r = await call(method, params ?? []);
        if (r && typeof r === 'object' && '__error' in (r as object)) {
          const e = (r as { __error: { code: number; message: string } }).__error;
          throw Object.assign(new Error(e.message), { code: e.code });
        }
        return r;
      },
    };
  });
  return state;
}
