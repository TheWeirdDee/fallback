// Builds both apps configured for the local fork E2E stack (ports/hostnames must match tests/e2e/run-stack.mjs).
import { spawnSync } from 'node:child_process';
const run = (cwd, env) => {
  const r = spawnSync('npx', ['next', 'build'], { cwd, env: { ...process.env, ...env }, stdio: 'inherit', shell: process.platform === 'win32' });
  if (r.status !== 0) process.exit(r.status ?? 1);
};
run('apps/recovery', { NEXT_PUBLIC_FALLBACK_ENV: 'fork', NEXT_PUBLIC_RPC_URLS: 'http://127.0.0.1:8551,http://localhost:8552', NEXT_PUBLIC_PRODUCT_URL: 'http://operator.localhost:3000' });
run('apps/operator', { FALLBACK_CHAIN_ENV: 'fork', FALLBACK_OPERATOR_ADDRESS: '0x0000000000000000000000000000000000000001', FALLBACK_OPERATOR_ORIGIN: 'http://operator.localhost:3000', FALLBACK_RECOVERY_ORIGIN: 'http://recovery.localhost:3100' });
