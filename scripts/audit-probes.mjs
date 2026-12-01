// Isolated, read-only configuration/session probes. No wallet signing or chain writes.
import { writeFileSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { appConfig, resetConfigForTests } from '../apps/operator/src/lib/config.ts';
import { getDb, openDb } from '../apps/operator/src/lib/db.ts';
import { sessionInfoFromToken } from '../apps/operator/src/lib/auth.ts';
import { createHash } from 'node:crypto';

process.env.FALLBACK_CHAIN_ENV = 'fork';
process.env.FALLBACK_DB_PATH = ':memory:';
process.env.FALLBACK_OPERATOR_ORIGIN = 'https://example.invalid:3000';
process.env.FALLBACK_RECOVERY_ORIGIN = 'https://example.invalid:3100';
process.env.FALLBACK_OPERATOR_ADDRESS = '0x0000000000000000000000000000000000000001';
resetConfigForTests();
const cfg = appConfig();
globalThis.__fallbackDb = openDb(':memory:');
globalThis.__fallbackDbPath = cfg.dbPath;
const token = 'audit-public-test-token';
getDb()
  .prepare('INSERT INTO sessions (token_hash,address,created_at,expires_at,preview) VALUES (?,?,?,?,0)')
  .run(createHash('sha256').update(token).digest('hex'), cfg.operatorAddress, Date.now(), Date.now() + 60000);
process.env.FALLBACK_OPERATOR_ADDRESS = '0x0000000000000000000000000000000000000002';
resetConfigForTests();
const session = sessionInfoFromToken(token);
let linuxPlatformCheck = 'not available';
try {
  const require = createRequire(import.meta.url);
  const checks = require(join(dirname(process.execPath), 'node_modules/npm/node_modules/npm-install-checks/lib/index.js'));
  const pkg = JSON.parse(readFileSync(new URL('../node_modules/@rolldown/binding-win32-x64-msvc/package.json', import.meta.url), 'utf8'));
  try {
    checks.checkPlatform(pkg, false, { os: 'linux', cpu: 'x64', libc: 'glibc' });
    linuxPlatformCheck = 'accepted';
  } catch (e) {
    linuxPlatformCheck = e.code;
  }
} catch {
  /* npm installations may have another layout; leave explicitly untested */
}
const result = {
  environment: 'isolated local test; no chain operations',
  sameHostnameDifferentPortsAccepted: new URL(cfg.operatorOrigin).hostname === new URL(cfg.recoveryOrigin).hostname,
  staleOperatorSessionAcceptedAfterRotation: session?.address !== appConfig().operatorAddress && !!session,
  requiredWindowsBindingOnLinux: linuxPlatformCheck,
  note: 'Rotation probe resets config to simulate a restart while retaining the database, as the production persistent database would.',
};
writeFileSync(new URL('../evidence/audit-probes-2026-12-01.json', import.meta.url), JSON.stringify(result, null, 2));
console.log(JSON.stringify(result, null, 2));
