// TEST HARNESS ONLY. A JSON-RPC pass-through proxy that can corrupt specific answers so the negative paths
// (wrong chain, tampered bytes, hash mismatch, outage, disagreement, stale head, swapped implementation) are tested
// against a real forked chain instead of mocks. Never imported by the production apps.
import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import { toFunctionSelector } from 'viem';

export type FaultMode =
  | { kind: 'pass' }
  | { kind: 'wrongChain'; chainId?: number }
  | { kind: 'tamperBytes' } // flip the first byte of SiteRegistry.read() results
  | { kind: 'tamperHash' } // flip the sha256 returned by fileInfo()
  | { kind: 'hideFiles' } // fileInfo() reports chunkCount 0 (file "missing")
  | { kind: 'error'; status?: number } // HTTP failure
  | { kind: 'hang' } // never answers
  | { kind: 'delay'; ms: number }
  | { kind: 'staleHead'; behind: number }
  | { kind: 'swapImplementation'; to: string }; // ERC-1967 slot read returns another address

export interface FaultProxy {
  url: string;
  port: number;
  setMode(m: FaultMode): void;
  mode(): FaultMode;
  requestCount(): number;
  stop(): Promise<void>;
}

const SEL_READ = toFunctionSelector('read(address,string)');
const SEL_INFO = toFunctionSelector('fileInfo(address,string)');
const IMPL_SLOT = '0x360894a13ba1a3210667c828492db98dca3e2076cc3735a920a3ca505d382bbc';

function flipFirstDataByte(result: string): string {
  // ABI: 0x | offset(32) | length(32) | data...
  const len = parseInt(result.slice(2 + 64, 2 + 128), 16);
  if (!Number.isFinite(len) || len === 0) return result;
  const at = 2 + 128;
  const b = (parseInt(result.slice(at, at + 2), 16) ^ 0x01).toString(16).padStart(2, '0');
  return result.slice(0, at) + b + result.slice(at + 2);
}
function flipInfoSha(result: string): string {
  // words: size, contentType offset, sha256, updatedAt, chunkCount
  const at = 2 + 64 * 2 + 62; // last byte of the sha word
  const b = (parseInt(result.slice(at, at + 2), 16) ^ 0x01).toString(16).padStart(2, '0');
  return result.slice(0, at) + b + result.slice(at + 2);
}
function zeroChunkCount(result: string): string {
  const at = 2 + 64 * 4;
  return result.slice(0, at) + '0'.repeat(64) + result.slice(at + 64);
}

function mutate(req: { method: string; params?: unknown[] }, result: unknown, mode: FaultMode): unknown {
  if (typeof result !== 'string' && !(mode.kind === 'staleHead')) return result;
  switch (mode.kind) {
    case 'wrongChain':
      return req.method === 'eth_chainId' ? '0x' + (mode.chainId ?? 1).toString(16) : result;
    case 'tamperBytes': {
      if (req.method !== 'eth_call') return result;
      const data = String((req.params?.[0] as { data?: string; input?: string })?.data ?? (req.params?.[0] as { input?: string })?.input ?? '');
      return data.startsWith(SEL_READ) ? flipFirstDataByte(result as string) : result;
    }
    case 'tamperHash':
    case 'hideFiles': {
      if (req.method !== 'eth_call') return result;
      const data = String((req.params?.[0] as { data?: string; input?: string })?.data ?? (req.params?.[0] as { input?: string })?.input ?? '');
      if (!data.startsWith(SEL_INFO)) return result;
      return mode.kind === 'tamperHash' ? flipInfoSha(result as string) : zeroChunkCount(result as string);
    }
    case 'staleHead':
      return req.method === 'eth_blockNumber' && typeof result === 'string' ? '0x' + (BigInt(result) - BigInt(mode.behind)).toString(16) : result;
    case 'swapImplementation':
      return req.method === 'eth_getStorageAt' && String(req.params?.[1]).toLowerCase() === IMPL_SLOT ? '0x' + '0'.repeat(24) + mode.to.toLowerCase().replace(/^0x/, '') : result;
    default:
      return result;
  }
}

export async function startFaultProxy(opts: { upstream: string; port?: number; host?: string; mode?: FaultMode }): Promise<FaultProxy> {
  let mode: FaultMode = opts.mode ?? { kind: 'pass' };
  let count = 0;
  const server: Server = createServer(async (rq: IncomingMessage, rs: ServerResponse) => {
    rs.setHeader('access-control-allow-origin', '*');
    rs.setHeader('access-control-allow-headers', '*');
    rs.setHeader('access-control-allow-methods', 'POST, OPTIONS');
    if (rq.method === 'OPTIONS') {
      rs.statusCode = 204;
      rs.end();
      return;
    }
    // test control channel: POST /__mode {kind,...} switches the fault mode from another process (e.g. Playwright workers)
    if (rq.url === '/__mode') {
      const chunks: Buffer[] = [];
      for await (const c of rq) chunks.push(c as Buffer);
      try {
        mode = JSON.parse(Buffer.concat(chunks).toString('utf8')) as FaultMode;
        rs.setHeader('content-type', 'application/json');
        rs.end(JSON.stringify({ ok: true, mode }));
      } catch {
        rs.statusCode = 400;
        rs.end('bad mode');
      }
      return;
    }
    count++;
    const m = mode;
    if (m.kind === 'hang') return; // never respond
    if (m.kind === 'error') {
      rs.statusCode = m.status ?? 503;
      rs.end('fault injected');
      return;
    }
    if (m.kind === 'delay') await new Promise((r) => setTimeout(r, m.ms));
    const chunks: Buffer[] = [];
    for await (const c of rq) chunks.push(c as Buffer);
    const body = Buffer.concat(chunks).toString('utf8');
    try {
      const up = await fetch(opts.upstream, { method: 'POST', headers: { 'content-type': 'application/json' }, body });
      const json = (await up.json()) as unknown;
      const reqs = JSON.parse(body) as Array<{ method: string; params?: unknown[]; id: number }> | { method: string; params?: unknown[]; id: number };
      const apply = (r: { id: number; result?: unknown }, q: { method: string; params?: unknown[] }) => (r && 'result' in r ? { ...r, result: mutate(q, r.result, m) } : r);
      const out = Array.isArray(json)
        ? (json as Array<{ id: number; result?: unknown }>).map((r) => apply(r, (reqs as Array<{ method: string; params?: unknown[]; id: number }>).find((q) => q.id === r.id) ?? { method: '' }))
        : apply(json as { id: number; result?: unknown }, reqs as { method: string });
      rs.setHeader('content-type', 'application/json');
      rs.end(JSON.stringify(out));
    } catch (e) {
      rs.statusCode = 502;
      rs.end(String(e));
    }
  });
  await new Promise<void>((res) => server.listen(opts.port ?? 0, opts.host ?? '127.0.0.1', res));
  const port = (server.address() as { port: number }).port;
  return {
    url: `http://${opts.host ?? '127.0.0.1'}:${port}`,
    port,
    setMode(m) {
      mode = m;
    },
    mode: () => mode,
    requestCount: () => count,
    stop: () =>
      new Promise<void>((res) => {
        server.closeAllConnections?.();
        server.close(() => res());
      }),
  };
}
