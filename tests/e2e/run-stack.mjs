// E2E stack orchestrator (TEST ENVIRONMENT). Starts: anvil fork of X Layer (chain 196) -> two fault-injection proxies
// (distinct hostnames = two "operators") -> recovery portal (static export, served by scripts/serve-static.mjs) -> operator dashboard. Writes the throwaway
// wallet to .data/e2e/wallet.json so the Playwright process can sign with it. Nothing here touches mainnet state.
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';
import { generatePrivateKey, privateKeyToAccount } from 'viem/accounts';
import { startFaultProxy } from '../../packages/chain/src/fault-proxy.ts';

const ROOT = resolve(import.meta.dirname, '../..');
const DATA = join(ROOT, '.data', 'e2e');
const FORK_URL = 'http://127.0.0.1:8545';
export const PORTS = { proxyA: 8551, proxyB: 8552, operator: 3000, recovery: 3100 };
const children = [];
const log = (...a) => console.log('[stack]', ...a);

async function chainId(url) {
  try { const r = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{"jsonrpc":"2.0","id":1,"method":"eth_chainId","params":[]}', signal: AbortSignal.timeout(2500) }); return Number(BigInt((await r.json()).result)); } catch { return null; }
}
async function waitFor(url, ms = 120000) { const end = Date.now() + ms; while (Date.now() < end) { try { const r = await fetch(url, { redirect: 'manual', signal: AbortSignal.timeout(3000) }); if (r.status < 500) return; } catch {} await new Promise((r) => setTimeout(r, 700)); } throw new Error('timeout waiting for ' + url); }
function run(name, cmd, args, env, cwd) {
  const c = spawn(cmd, args, { cwd, env: { ...process.env, ...env }, stdio: ['ignore', 'pipe', 'pipe'], shell: process.platform === 'win32' });
  c.stdout.on('data', (d) => process.stdout.write(`[${name}] ${d}`)); c.stderr.on('data', (d) => process.stderr.write(`[${name}] ${d}`));
  children.push(c); return c;
}
const shutdown = () => { for (const c of children) { try { c.kill(); } catch {} } process.exit(0); };
process.on('SIGINT', shutdown); process.on('SIGTERM', shutdown);

mkdirSync(DATA, { recursive: true });
rmSync(join(DATA, 'fallback.db'), { force: true }); rmSync(join(DATA, 'fallback.db-wal'), { force: true }); rmSync(join(DATA, 'fallback.db-shm'), { force: true });

if ((await chainId(FORK_URL)) !== 196) {
  const bin = process.env.ANVIL_BIN ?? join(homedir(), '.foundry', 'bin', process.platform === 'win32' ? 'anvil.exe' : 'anvil');
  log('starting anvil fork of', process.env.FORK_UPSTREAM ?? 'https://rpc.xlayer.tech');
  run('anvil', bin, ['--fork-url', process.env.FORK_UPSTREAM ?? 'https://rpc.xlayer.tech', '--fork-block-number', String(process.env.FORK_BLOCK ?? 77353000), '--chain-id', '196', '--port', '8545', '--auto-impersonate', '--silent', '--block-time', '2', '--retries', '20', '--fork-retry-backoff', '1500', '--timeout', '60000'], {}, ROOT);
  for (let i = 0; i < 90 && (await chainId(FORK_URL)) !== 196; i++) await new Promise((r) => setTimeout(r, 1000));
  if ((await chainId(FORK_URL)) !== 196) throw new Error('anvil fork failed to start');
}
const pa = await startFaultProxy({ upstream: FORK_URL, port: PORTS.proxyA, host: '127.0.0.1' });
// reachable as localhost:8552 => different hostname => different operator. Listens on '::' (IPv4 + IPv6): Firefox resolves
// `localhost` to ::1 first, and an IPv4-only listener made the second operator unreachable there (3 Dec 2026).
const pb = await startFaultProxy({ upstream: FORK_URL, port: PORTS.proxyB, host: '::' });
log('fault proxies', pa.url, pb.url);

const key = generatePrivateKey();
const account = privateKeyToAccount(key);
writeFileSync(join(DATA, 'wallet.json'), JSON.stringify({ privateKey: key, address: account.address, note: 'throwaway fork-only key generated per run; holds no real funds' }, null, 2));
await fetch(FORK_URL, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'anvil_setBalance', params: [account.address, '0x' + (10n ** 18n).toString(16)] }) });

const RPCS = `http://127.0.0.1:${PORTS.proxyA},http://localhost:${PORTS.proxyB}`;
const OP = `http://operator.localhost:${PORTS.operator}`;
const REC = `http://recovery.localhost:${PORTS.recovery}`;
// the exported static site, exactly as it would be deployed (including its _headers file)
run('recovery', 'node', [join(ROOT, 'scripts/serve-static.mjs'), join(ROOT, 'apps/recovery/out'), String(PORTS.recovery)], {}, ROOT);
run('operator', 'npx', ['next', 'start', '-p', String(PORTS.operator)], {
  FALLBACK_CHAIN_ENV: 'fork', FALLBACK_RPC_URLS: RPCS, FALLBACK_OPERATOR_ADDRESS: account.address, FALLBACK_OPERATOR_ORIGIN: OP, FALLBACK_RECOVERY_ORIGIN: REC, FALLBACK_DB_PATH: join(DATA, 'fallback.db'), FALLBACK_DRILL_PROBE_BASE: `http://localhost:${PORTS.operator}`,
}, join(ROOT, 'apps/operator'));
await waitFor(`http://localhost:${PORTS.recovery}/`);
await waitFor(`http://localhost:${PORTS.operator}/login`);
log('READY operator', OP, 'recovery', REC, 'wallet', account.address);
await new Promise(() => {});
