// What would publishing this folder involve? Runs the product's own validator, manifest builder and publication planner
// on a local folder and prints file count, bytes, transaction count, payload size and the planner's gas ESTIMATE.
// Read-only: no network, no keys, no transactions. Cost in OKB is only printed when you pass a gas price you read live.
//   node --experimental-strip-types scripts/plan-size.mjs <folder> [--gas-price-wei <wei>]
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { relative, resolve, sep } from 'node:path';
import { buildManifest, manifestDigest, validateFiles } from '../packages/core/src/index.ts';
import { buildPublicationPlan, chainConfig } from '../packages/chain/src/index.ts';

const [dir, ...rest] = process.argv.slice(2);
if (!dir) {
  console.error('usage: node --experimental-strip-types scripts/plan-size.mjs <folder> [--gas-price-wei <wei>]');
  process.exit(2);
}
const gi = rest.indexOf('--gas-price-wei');
const gasPriceWei = gi >= 0 ? BigInt(rest[gi + 1]) : null;
const root = resolve(dir);
const walk = (d) => readdirSync(d).flatMap((n) => (statSync(resolve(d, n)).isDirectory() ? walk(resolve(d, n)) : [resolve(d, n)]));
const raw = walk(root).map((f) => ({ path: relative(root, f).split(sep).join('/'), bytes: new Uint8Array(readFileSync(f)) }));

const report = await validateFiles(raw);
if (!report.ok) {
  console.error('Rejected by the Fallback validator:');
  console.error(JSON.stringify({ global: report.globalIssues, files: report.files.filter((f) => f.status === 'rejected') }, null, 2));
  process.exit(1);
}
const manifest = buildManifest({ report, chainId: 196, appVersion: '1.0.0', sourceCommit: null });
const digest = await manifestDigest(manifest);
const cfg = chainConfig('mainnet');
// any container address gives the same transaction count, payload and gas model; only the target differs
const files = report.accepted.map((a) => ({ path: a.path, bytes: a.bytes, contentType: a.contentType, sha256: a.sha256 }));
const plan = await buildPublicationPlan({ chainId: 196, registry: cfg.registry, container: '0x0000000000000000000000000000000000000001', files, manifest });
const bytes = files.reduce((s, f) => s + f.bytes.length, 0);
const out = {
  folder: dir,
  files: files.length,
  siteBytes: bytes,
  manifestDigest: digest,
  transactions: plan.totals.txCount,
  payloadBytes: plan.totals.payloadBytes,
  estimatedGas: plan.totals.estGas,
  gasModel: plan.gasModel,
  ...(gasPriceWei !== null ? { gasPriceWei: gasPriceWei.toString(), estimatedCostOKB: Number((BigInt(plan.totals.estGas) * gasPriceWei * 1000000n) / 10n ** 18n) / 1e6 } : {}),
  note: 'estimatedGas is the planner estimate, not a measurement. Container opening/activation fees are separate and read live in the dashboard.',
};
console.log(JSON.stringify(out, null, 2));
