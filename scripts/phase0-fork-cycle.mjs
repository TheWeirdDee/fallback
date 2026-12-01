// Phase 0 (write half, FORK ONLY): rehearse the complete publish flow against the REAL X Layer contract
// bytecode on a local anvil fork (chain id 196, forked from mainnet). NOTHING here touches mainnet and
// the evidence is labelled "fork". A throwaway key is generated per run and funded with anvil_setBalance.
//
//   anvil --fork-url https://rpc.xlayer.tech --chain-id 196 --port 8545 --auto-impersonate
//   node scripts/phase0-fork-cycle.mjs
//
// Flow: mint NAND on existing CPU -> tapeout (1 NAND circuit) -> open container -> DomainBinding.bind -> putFile/appendChunk
//       -> independent read-back with the pinned TapeKit kernel + SHA-256 compare against the local files.
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { createPublicClient, createWalletClient, http, parseAbi, parseEventLogs, toHex, stringToHex, formatEther, defineChain } from 'viem';
import { generatePrivateKey, privateKeyToAccount } from 'viem/accounts';
import { createChainKernel } from '../packages/tapekit-kernel/src/kernel.js';
import { XLAYER_MAINNET } from '../packages/tapekit-kernel/src/config.js';

const RPC = process.env.FORK_RPC || 'http://127.0.0.1:8545';
const RPC_B = RPC.replace('127.0.0.1', 'localhost'); // second "operator" by hostname: FORK TEST ONLY
const SITE_DIR = process.argv[2] || 'tests/fixtures/sites/harbor-demo';
const CHUNK = 24_000;
const C = XLAYER_MAINNET;
const chain = defineChain({ id: 196, name: 'X Layer (local fork)', nativeCurrency: { name: 'OKB', symbol: 'OKB', decimals: 18 }, rpcUrls: { default: { http: [RPC] } } });
const pub = createPublicClient({ chain, transport: http(RPC) });
const key = generatePrivateKey();
const account = privateKeyToAccount(key);
const wallet = createWalletClient({ account, chain, transport: http(RPC) });

const log = {
  schema: 'fallback.phase0.fork-cycle/1',
  environment: 'LOCAL ANVIL FORK of X Layer mainnet (NOT mainnet, NOT a real publication)',
  rpc: RPC,
  startedAt: new Date().toISOString(),
  account: account.address,
  steps: [],
};
const step = (name, data) => {
  log.steps.push({ name, at: new Date().toISOString(), ...data });
  console.log('•', name, JSON.stringify(data, (_, v) => (typeof v === 'bigint' ? v.toString() : v)).slice(0, 300));
};

const abis = {
  factory: parseAbi([
    'function createCPU(string name,string symbol,string story,uint256 transistorSupply,uint256 mintPrice) payable returns (address transistors,address circuits)',
    'function deployFee() view returns (uint256)',
    'function cpuCount() view returns (uint256)',
    'event CPUCreated(address indexed circuits,address indexed transistors,address indexed creator,string name,uint256 supply,uint256 mintPrice)',
  ]),
  transistors: parseAbi(['function mint(uint256 id,uint256 amount) payable', 'function protocolFee() view returns (uint256)', 'function mintPrice() view returns (uint256)']),
  circuits: parseAbi([
    'function tapeout(bytes nl,uint32 nIn,uint32 nOut) payable returns (uint256 id)',
    'function TAPEOUT_FEE() view returns (uint256)',
    'function ownerOf(uint256) view returns (address)',
    'event TapedOut(uint256 indexed circuitId,address indexed author,uint32 gateCount,uint32 nState)',
  ]),
  opener: parseAbi([
    'function open(address circuits,uint256 id) payable returns (address)',
    'function FEE() view returns (uint256)',
    'function accountOf(address circuits,uint256 id) view returns (address)',
    'function isOpened(address circuits,uint256 id) view returns (bool)',
  ]),
  binding: parseAbi([
    'function bind(string name,address container,uint256 months) payable',
    'function monthlyFee() view returns (uint256)',
    'function isContainerLive(address) view returns (bool)',
    'function isLive(string,address) view returns (bool)',
  ]),
  registry: parseAbi([
    'function putFile(address container,string path,string contentType,bytes32 sha256Hash,bytes data)',
    'function appendChunk(address container,string path,uint256 expectIndex,bytes data)',
    'function setFallback(address container,string path)',
  ]),
};
const CT = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.png': 'image/png', '.txt': 'text/plain; charset=utf-8' };
const ext = (p) => p.slice(p.lastIndexOf('.'));
function walk(dir) {
  return readdirSync(dir).flatMap((n) => {
    const f = join(dir, n);
    return statSync(f).isDirectory() ? walk(f) : [f];
  });
}
async function send(label, req) {
  const hash = await wallet.writeContract(req);
  const rcpt = await pub.waitForTransactionReceipt({ hash });
  if (rcpt.status !== 'success') throw new Error(`${label} reverted: ${hash}`);
  step(label, { tx: hash, block: rcpt.blockNumber.toString(), gasUsed: rcpt.gasUsed.toString() });
  return rcpt;
}

const chainId = await pub.getChainId();
if (chainId !== 196) throw new Error('wrong chain id ' + chainId);
await pub.request({ method: 'anvil_setBalance', params: [account.address, toHex(10n ** 18n)] }); // 1 OKB, fork only
step('fund throwaway key (anvil_setBalance, fork only)', { chainId, balanceOKB: formatEther(await pub.getBalance({ address: account.address })) });

// 1. circuit + container on an EXISTING CPU (createCPU reverts on the live factory since its 2026-10 upgrade; see DECISIONS.md)
const capAbi = parseAbi(['function supplyCap() view returns (uint256)', 'function minted() view returns (uint256)']);
let cpuNumber = process.env.CPU_NUMBER ? BigInt(process.env.CPU_NUMBER) : 0n;
let circuits, transistors;
for (; ; cpuNumber++) {
  circuits = await pub.readContract({ address: C.factory, abi: parseAbi(['function cpuAt(uint256) view returns (address)']), functionName: 'cpuAt', args: [cpuNumber] });
  transistors = await pub.readContract({ address: circuits, abi: parseAbi(['function transistors() view returns (address)']), functionName: 'transistors' });
  const [cap, minted] = await Promise.all([
    pub.readContract({ address: transistors, abi: capAbi, functionName: 'supplyCap' }),
    pub.readContract({ address: transistors, abi: capAbi, functionName: 'minted' }),
  ]);
  if (minted < cap) {
    step('selected existing CPU with mint capacity', { cpuNumber: cpuNumber.toString(), circuits, transistors, supplyCap: cap.toString(), minted: minted.toString() });
    break;
  }
  if (process.env.CPU_NUMBER || cpuNumber > 60n) throw new Error('no CPU with capacity found');
}
const protocolFee = await pub.readContract({ address: transistors, abi: abis.transistors, functionName: 'protocolFee' });
const mintPrice = await pub.readContract({ address: transistors, abi: abis.transistors, functionName: 'mintPrice' });
await send('transistors.mint(NAND x1)', { address: transistors, abi: abis.transistors, functionName: 'mint', args: [0n, 1n], value: mintPrice + protocolFee });
const tapeFee = await pub.readContract({ address: circuits, abi: abis.circuits, functionName: 'TAPEOUT_FEE' });
// netlist: one NAND(in0,in1): 0x00 | a:u24 | b:u24 ; nIn=2 nOut=1
const r3 = await send('circuits.tapeout(1 NAND)', { address: circuits, abi: abis.circuits, functionName: 'tapeout', args: ['0x00000002000003', 2, 1], value: tapeFee });
const tokenId = parseEventLogs({ abi: abis.circuits, logs: r3.logs, eventName: 'TapedOut' })[0].args.circuitId;
const openFee = await pub.readContract({ address: C.opener, abi: abis.opener, functionName: 'FEE' });
await send('opener.open', { address: C.opener, abi: abis.opener, functionName: 'open', args: [circuits, tokenId], value: openFee });
const container = await pub.readContract({ address: C.opener, abi: abis.opener, functionName: 'accountOf', args: [circuits, tokenId] });
const name = `${tokenId}.2.${cpuNumber}.tape`;
const monthlyFee = await pub.readContract({ address: C.binding, abi: abis.binding, functionName: 'monthlyFee' });
await send('binding.bind (activate name x1 month)', { address: C.binding, abi: abis.binding, functionName: 'bind', args: [name, container, 1n], value: monthlyFee });
log.identity = { name, chainId, cpuNumber: cpuNumber.toString(), circuits, transistors, tokenId: tokenId.toString(), container, registry: C.registries[0], binding: C.binding };
log.fees = {
  mintPriceOKB: formatEther(mintPrice),
  protocolFeeOKB: formatEther(protocolFee),
  tapeoutFeeOKB: formatEther(tapeFee),
  openFeeOKB: formatEther(openFee),
  monthlyFeeOKB: formatEther(monthlyFee),
  note: 'read live from the forked contracts',
};

// 2. publish files (putFile + appendChunk) -- this is the Fallback publication adapter's job
const files = walk(SITE_DIR)
  .map((f) => ({ path: relative(SITE_DIR, f).split(sep).join('/'), bytes: readFileSync(f) }))
  .sort((a, b) => (a.path < b.path ? -1 : 1));
let gasTotal = 0n;
for (const f of files) {
  const sha = '0x' + createHash('sha256').update(f.bytes).digest('hex');
  const chunks = [];
  for (let o = 0; o < Math.max(f.bytes.length, 1); o += CHUNK) chunks.push(f.bytes.subarray(o, o + CHUNK));
  const ct = CT[ext(f.path)] || 'application/octet-stream';
  let r = await send(`registry.putFile ${f.path} (${f.bytes.length} B, ${chunks.length} chunk${chunks.length > 1 ? 's' : ''})`, {
    address: C.registries[0],
    abi: abis.registry,
    functionName: 'putFile',
    args: [container, f.path, ct, sha, toHex(chunks[0])],
  });
  gasTotal += r.gasUsed;
  for (let i = 1; i < chunks.length; i++) {
    r = await send(`registry.appendChunk ${f.path} #${i}`, { address: C.registries[0], abi: abis.registry, functionName: 'appendChunk', args: [container, f.path, BigInt(i), toHex(chunks[i])] });
    gasTotal += r.gasUsed;
  }
}
await send('registry.setFallback(index.html)', { address: C.registries[0], abi: abis.registry, functionName: 'setFallback', args: [container, 'index.html'] });
log.publish = { fileCount: files.length, totalBytes: files.reduce((s, f) => s + f.bytes.length, 0), putFileAndAppendGas: gasTotal.toString() };

// 3. independent read-back: fresh kernel instance, two hostnames (= 2 "operators" in fork mode), implementation pin, pinned block
await new Promise((r) => setTimeout(r, 3000)); // let the pin (latest-2) pass the publish blocks
const kernel = createChainKernel({ network: { ...C, rpcs: [RPC, RPC_B] }, rpcUrls: [RPC, RPC_B] });
const res = await kernel.resolve(name, { fresh: true });
step('kernel.resolve', { status: res.status, block: res.block, container: res.container, paidVia: res.paidVia });
if (res.status !== 'ok') throw new Error('site not ok: ' + res.status);
const man = await kernel.manifest(res);
const verify = [];
for (const f of files) {
  const got = await kernel.getFile(res, man, f.path);
  const local = '0x' + createHash('sha256').update(f.bytes).digest('hex');
  const ok = got && got.verified && got.sha256 === local && Buffer.compare(Buffer.from(got.bytes), f.bytes) === 0;
  verify.push({ path: f.path, size: f.bytes.length, retrievedSize: got?.size, onchainSha256: got?.declaredSha, recomputed: got?.sha256, localSha256: local, match: !!ok });
}
log.verification = { pinnedBlock: res.block, manifestPaths: man.paths, files: verify, allMatch: verify.every((v) => v.match) && man.paths.length === files.length };
console.table(verify.map((v) => ({ path: v.path, size: v.size, match: v.match })));
log.finishedAt = new Date().toISOString();
mkdirSync('evidence/fork', { recursive: true });
const out = `evidence/fork/phase0-fork-cycle-${log.finishedAt.replace(/[:.]/g, '-')}.json`;
writeFileSync(
  out,
  JSON.stringify(log, (_, v) => (typeof v === 'bigint' ? v.toString() : v), 2),
);
console.log(log.verification.allMatch ? 'PASS (fork)' : 'FAIL', out);
process.exit(log.verification.allMatch ? 0 : 1);
