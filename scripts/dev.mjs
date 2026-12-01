// Starts BOTH apps for local use.
//   npm run dev     -> next dev   (hot reload)
//   npm run start   -> next start (after `npm run build`)
// Defaults are LOCAL and safe: fork test environment, no real funds, localhost origins on different ports, and a
// preview sign-in so you can look at the pages without a wallet extension (development mode only).
// Override anything by setting the variable before running. Nothing here is a secret.
import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import { resolve } from 'node:path';

const mode = process.argv[2] === 'start' ? 'start' : 'dev';
const root = resolve(import.meta.dirname, '..');
const env = process.env;
const chainEnv = env.FALLBACK_CHAIN_ENV ?? 'fork';
const rpcs = env.FALLBACK_RPC_URLS ?? (chainEnv === 'fork' ? 'http://127.0.0.1:8545,http://localhost:8545' : undefined);

const operatorEnv = {
  FALLBACK_CHAIN_ENV: chainEnv,
  FALLBACK_OPERATOR_ADDRESS: env.FALLBACK_OPERATOR_ADDRESS ?? '0x000000000000000000000000000000000000dEaD', // placeholder: set your real wallet address for real use
  FALLBACK_OPERATOR_ORIGIN: env.FALLBACK_OPERATOR_ORIGIN ?? `http://localhost:${Number(env.OPERATOR_PORT ?? 3000)}`,
  // a different HOSTNAME from the dashboard, so its session cookie can never reach the recovery portal
  FALLBACK_RECOVERY_ORIGIN: env.FALLBACK_RECOVERY_ORIGIN ?? `http://127.0.0.1:${Number(env.RECOVERY_PORT ?? 3100)}`,
  FALLBACK_DEV_LOGIN: mode === 'dev' ? (env.FALLBACK_DEV_LOGIN ?? '1') : '0',
  ...(rpcs ? { FALLBACK_RPC_URLS: rpcs } : {}),
};
const recoveryEnv = {
  NEXT_PUBLIC_FALLBACK_ENV: env.NEXT_PUBLIC_FALLBACK_ENV ?? chainEnv,
  ...((env.NEXT_PUBLIC_RPC_URLS ?? rpcs) ? { NEXT_PUBLIC_RPC_URLS: env.NEXT_PUBLIC_RPC_URLS ?? rpcs } : {}),
};

const OPERATOR_PORT = Number(env.OPERATOR_PORT ?? 3000);
const RECOVERY_PORT = Number(env.RECOVERY_PORT ?? 3100);
const kids = [];
function run(name, cwd, port, extra) {
  const c = spawn('npx', ['next', mode, '-p', String(port)], { cwd: resolve(root, cwd), env: { ...env, ...extra }, stdio: ['ignore', 'pipe', 'pipe'], shell: process.platform === 'win32' });
  const tag = (d) =>
    String(d)
      .split(/\r?\n/)
      .filter((l) => l.trim() && !/NO_COLOR|trace-warnings|DEP0190|trace-deprecation|ExperimentalWarning/.test(l))
      .forEach((l) => console.log(`[${name}] ${l}`));
  c.stdout.on('data', tag);
  c.stderr.on('data', tag);
  c.on('exit', (code) => {
    console.log(`[${name}] exited (${code})`);
    shutdown(code ?? 0);
  });
  kids.push(c);
}
function shutdown(code = 0) {
  for (const k of kids) {
    try {
      k.kill();
    } catch {
      /* already gone */
    }
  }
  process.exit(code);
}
process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));

// fail early with a clear message if something already listens on our ports (a previous run that was not stopped)
const busy = [];
for (const port of [OPERATOR_PORT, RECOVERY_PORT]) {
  const inUse = await new Promise((done) => {
    const s = createServer();
    s.once('error', () => done(true));
    s.once('listening', () => s.close(() => done(false)));
    s.listen(port, '0.0.0.0');
  });
  if (inUse) busy.push(port);
}
if (busy.length) {
  console.error(
    `\nPort ${busy.join(' and ')} is already in use: another Fallback (or other program) is still running there.\nStop it first. On Windows (PowerShell):\n  Get-NetTCPConnection -LocalPort ${busy.join(',')} -State Listen | ForEach-Object { Stop-Process -Id $_.OwningProcess -Force }\nthen run  npm run ${mode}  again, or choose other ports:  $env:OPERATOR_PORT=3001; $env:RECOVERY_PORT=3101; npm run ${mode}\n`,
  );
  process.exit(1);
}

run('recovery', 'apps/recovery', RECOVERY_PORT, recoveryEnv);
run('operator', 'apps/operator', OPERATOR_PORT, operatorEnv);

console.log(`
Fallback (${mode}) is starting:
  Operator dashboard : http://localhost:${OPERATOR_PORT}   ${mode === 'dev' && chainEnv === 'fork' ? '(use "Open the dashboard (preview)" on the sign-in page: no wallet needed to LOOK)' : ''}
  Recovery portal    : http://127.0.0.1:${RECOVERY_PORT}
  Environment        : ${chainEnv === 'fork' ? 'FORK TEST (not X Layer mainnet)' : 'X Layer MAINNET'}
Publishing/verifying needs a chain: for a local test chain run  npm run dev:chain  in another terminal. Ctrl+C stops both.
`);
