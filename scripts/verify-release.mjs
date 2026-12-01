// Read-only independent verification of a recovery link, from the command line. Same verifier as the product.
//   node scripts/verify-release.mjs "<recovery-url-or-payload>" [--env mainnet|fork] [--rpc url1,url2]
// Prints the verdict and writes the full evidence JSON to evidence/chain/<env>/. Never sends a transaction, never needs a key.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { claimFromPayload, decodeRecoveryPayload, statusFor, verifyApproval } from '../packages/core/src/index.ts';
import { chainConfig, verifyRelease, viemCrossCheck } from '../packages/chain/src/index.ts';

const args = process.argv.slice(2);
const flag = (n) => {
  const i = args.indexOf(n);
  return i >= 0 ? args[i + 1] : undefined;
};
const input = args.find((a) => !a.startsWith('--') && a !== flag('--env') && a !== flag('--rpc'));
if (!input) {
  console.error('usage: node scripts/verify-release.mjs "<recovery url>" [--env mainnet|fork] [--rpc a,b]');
  process.exit(2);
}
const token = input.includes('#') ? input.slice(input.indexOf('#') + 1) : input;
const dec = decodeRecoveryPayload(token);
if (!dec.ok) {
  console.error('NOT A VALID RECOVERY LINK:', dec.reason);
  process.exit(2);
}
const p = dec.payload;
const env = flag('--env') ?? p.env;
if (env !== p.env) {
  console.error(`REFUSED: link is for "${p.env}" but --env is "${env}"`);
  process.exit(2);
}
const rpcs = flag('--rpc')
  ?.split(',')
  .map((s) => s.trim())
  .filter(Boolean);
const cfg = chainConfig(env, rpcs);

const sig = await verifyApproval(claimFromPayload(p), p.signature, p.approver);
console.log(`environment : ${env === 'mainnet' ? 'X Layer mainnet' : 'FORK TEST ENVIRONMENT (not mainnet)'}`);
console.log(`publisher   : ${p.publisher}  version ${p.version}  ${p.name}`);
console.log(`approval    : ${sig.ok ? 'signature valid, signer ' + sig.signer : 'INVALID (' + sig.reason + ')'}`);
if (!sig.ok) process.exit(1);

const ev = await verifyRelease(
  { chainId: p.chainId, registry: p.registry, container: p.container, circuits: p.circuits, tokenId: p.tokenId, name: p.name, manifestDigest: p.manifestDigest },
  { config: cfg, crossCheck: viemCrossCheck(cfg.rpcs[cfg.rpcs.length - 1]) },
);
const st = statusFor(ev.verdict, ev.reasons);
console.log(`verdict     : ${ev.verdict}  (${st.label})`);
console.log(`block       : ${ev.pinnedBlock}  safe block: ${ev.safeBlock}  finality: ${ev.finality}`);
console.log(`files       : ${ev.compare ? `${ev.compare.verifiedFiles}/${ev.compare.expectedFiles} verified` : 'no comparison'}`);
for (const m of ev.messages) console.log('note        :', m);
const dir = join('evidence', 'chain', env);
mkdirSync(dir, { recursive: true });
const file = join(dir, `verify-${p.releaseId}-${ev.completedAt.replace(/[:.]/g, '-')}.json`);
writeFileSync(
  file,
  JSON.stringify({ link: { ...p }, evidence: ev }, (_, v) => (typeof v === 'bigint' ? v.toString() : v), 2),
);
console.log('evidence    :', file);
process.exit(ev.verdict === 'MATCH' ? 0 : 1);
