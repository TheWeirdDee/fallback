// Second, differently-built read path: raw eth_call through viem against ONE node at the SAME pinned block.
// It re-reads fileInfo for every path and lets the verifier compare it with what the quorum kernel saw.
import { createPublicClient, http } from 'viem';
import { registryAbi } from './abi.ts';
import type { CrossCheck } from './verifier.ts';

export function viemCrossCheck(rpcUrl: string, timeoutMs = 20_000): CrossCheck {
  const client = createPublicClient({ transport: http(rpcUrl, { timeout: timeoutMs, retryCount: 1 }) });
  return async ({ block, registry, container, paths }) => {
    const out: Array<{ path: string; size: number; sha256: string; chunkCount: number }> = [];
    for (const path of paths) {
      const r = await client.readContract({ address: registry, abi: registryAbi, functionName: 'fileInfo', args: [container, path], blockNumber: block });
      out.push({ path, size: Number(r[0]), sha256: r[2].toLowerCase(), chunkCount: Number(r[4]) });
    }
    return out;
  };
}
