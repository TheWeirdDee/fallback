// Phase 0 (read half): prove, against REAL X Layer mainnet data, that we can
//   1. confirm chain id + deployed bytecode + proxy implementation identity,
//   2. read a published site's file bytes through the pinned TapeKit kernel (2-operator agreement),
//   3. read the same bytes again through a SEPARATE code path (viem + raw eth_call to a single RPC),
//   4. recompute SHA-256 with Node crypto (not the kernel's hasher) and compare to the on-chain digest.
// Nothing is written to chain. Output: evidence/chain/phase0-live-read-<utc>.json + raw bytes.
import { createHash } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { createPublicClient, http, parseAbi, keccak256, toHex } from 'viem';
import { createChainKernel } from '../packages/tapekit-kernel/src/kernel.js';
import { XLAYER_MAINNET, IMPL_SLOT } from '../packages/tapekit-kernel/src/config.js';

const NAME = process.argv[2] || '2.2.0.tape';
const RPCS = ['https://rpc.xlayer.tech', 'https://xlayer.drpc.org'];
const out = { schema: 'fallback.phase0.live-read/1', startedAt: new Date().toISOString(), name: NAME, environment: 'X Layer mainnet (live)', checks: {} };
const fail = (m) => {
  out.error = m;
  console.error('FAIL:', m);
  finish(1);
};
function finish(code) {
  mkdirSync('evidence/chain', { recursive: true });
  out.finishedAt = new Date().toISOString();
  const f = `evidence/chain/phase0-live-read-${out.finishedAt.replace(/[:.]/g, '-')}.json`;
  writeFileSync(f, JSON.stringify(out, null, 2));
  console.log('evidence written:', f);
  process.exit(code);
}

// 1. chain id + code + implementation slots, per RPC
out.checks.rpc = {};
for (const url of RPCS) {
  const c = createPublicClient({ transport: http(url, { timeout: 20000 }) });
  const r = { chainId: await c.getChainId() };
  r.code = {};
  for (const [k, a] of Object.entries({ factory: XLAYER_MAINNET.factory, opener: XLAYER_MAINNET.opener, registry: XLAYER_MAINNET.registries[0], binding: XLAYER_MAINNET.binding })) {
    const code = await c.getCode({ address: a });
    r.code[k] = { address: a, bytes: code ? (code.length - 2) / 2 : 0, keccak: code ? keccak256(code) : null };
  }
  r.impl = {};
  for (const a of [XLAYER_MAINNET.registries[0], XLAYER_MAINNET.binding]) {
    const s = await c.getStorageAt({ address: a, slot: IMPL_SLOT });
    r.impl[a] = '0x' + s.slice(-40);
    r.impl[a + ':accepted'] = XLAYER_MAINNET.expectedImpl[a].includes(r.impl[a]);
  }
  out.checks.rpc[url] = r;
  if (r.chainId !== 196) fail(`wrong chain id from ${url}: ${r.chainId}`);
  if (Object.values(r.code).some((x) => !x.bytes)) fail(`missing bytecode via ${url}`);
  if (Object.entries(r.impl).some(([k, v]) => k.endsWith(':accepted') && !v)) fail(`implementation not accepted via ${url}`);
}

// 2. kernel read (quorum across two operators, pinned block)
const kernel = createChainKernel({ network: XLAYER_MAINNET, rpcUrls: RPCS });
const t0 = Date.now();
const res = await kernel.resolve(NAME);
out.checks.kernel = { block: res.block, status: res.status, container: res.container, holder: res.holder, paidVia: res.paidVia, stores: res.stores };
if (res.status !== 'ok') fail(`site status is ${res.status}`);
const man = await kernel.manifest(res);
out.checks.kernel.paths = man.paths;
out.checks.kernel.registry = man.registry;
const files = [];
for (const p of man.paths) {
  const f = await kernel.getFile(res, man, p);
  files.push(f);
}
out.checks.kernel.files = files.map((f) => ({ path: f.path, size: f.size, declaredSha: f.declaredSha, kernelSha: f.sha256, status: f.status, verified: f.verified }));
out.checks.kernel.elapsedMs = Date.now() - t0;

// 3. separate path: viem raw eth_call at the SAME pinned block, single RPC, own ABI decoding
const abi = parseAbi([
  'function fileInfo(address container, string path) view returns (uint32 size, string contentType, bytes32 sha256Hash, uint40 updatedAt, uint256 chunkCount)',
  'function read(address container, string path) view returns (bytes)',
]);
const vc = createPublicClient({ transport: http(RPCS[1], { timeout: 30000 }) });
const blockNumber = BigInt(res.block);
out.checks.independent = { rpc: RPCS[1], blockNumber: blockNumber.toString(), files: [] };
mkdirSync('evidence/chain/raw', { recursive: true });
for (const kf of files) {
  const info = await vc.readContract({ address: man.registry, abi, functionName: 'fileInfo', args: [res.container, kf.path], blockNumber });
  const bytesHex = await vc.readContract({ address: man.registry, abi, functionName: 'read', args: [res.container, kf.path], blockNumber });
  const bytes = Buffer.from(bytesHex.slice(2), 'hex');
  const nodeSha = '0x' + createHash('sha256').update(bytes).digest('hex');
  const rec = {
    path: kf.path,
    onchainSize: Number(info[0]),
    onchainContentType: info[1],
    onchainSha256: info[2],
    updatedAt: Number(info[3]),
    chunkCount: Number(info[4]),
    retrievedBytes: bytes.length,
    recomputedSha256: nodeSha,
    sizeMatches: bytes.length === Number(info[0]),
    hashMatches: nodeSha === info[2].toLowerCase(),
    kernelAgrees: kf.sha256 === nodeSha,
  };
  const rawName = `evidence/chain/raw/${NAME}-${kf.path.replace(/[^\w.-]/g, '_')}`;
  writeFileSync(rawName, bytes);
  rec.rawFile = rawName;
  out.checks.independent.files.push(rec);
  console.log(JSON.stringify(rec));
  if (!rec.sizeMatches || !rec.hashMatches || !rec.kernelAgrees) fail(`verification failed for ${kf.path}`);
}
out.result = 'PASS: published bytes read through two independent code paths; Node SHA-256 equals on-chain digest; size matches';
out.limits = 'READ-ONLY proof against a site published by a third party. It proves the read/verify path, NOT that Fallback published anything.';
finish(0);
