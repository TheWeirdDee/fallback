// Operator-side domain service. Every state change goes through `transition()` (compare-and-swap on state_version,
// validated by @fallback/core's state machine, logged to the append-only event table). Publication, independent
// verification and approval are separate steps; nothing here infers one from another.
import { randomUUID } from 'node:crypto';
import { getAddress } from 'viem';
import {
  approvalBlockers,
  approvalMessage,
  APPROVAL_POLICY,
  buildManifest,
  decodeRecoveryPayload,
  encodeRecoveryPayload,
  manifestDigest,
  newNonce,
  nextState,
  releaseDigest,
  TransitionError,
  validateAppVersion,
  validateSourceCommit,
  verifyApproval,
  type ApprovalClaim,
  type Manifest,
  type ReleaseEvent,
  type ReleaseState,
  type ValidationReport,
  type RecoveryPayload,
  type VerificationFacts,
  buildRecoveryUrl,
  MANIFEST_PATH,
} from '@fallback/core';
import {
  aggregatePublication,
  buildPublicationPlan,
  classifyTransaction,
  circuitFromTapeoutLogs,
  clientFor,
  DEFAULT_POLICY,
  findProcessorWithCapacity,
  quoteCircuitAcquisition,
  quoteSetup,
  type CircuitAcquisitionQuote,
  readContainerState,
  registryAbi,
  remainingTransactions,
  verifyRelease,
  viemCrossCheck,
  type ChainFileState,
  type PlanTx,
  type PublicationPlan,
  type PublishFile,
  type VerificationEvidence,
  type SetupQuote,
} from '@fallback/chain';
import { appConfig } from './config.ts';
import { getDb, nowMs, tx, type Db } from './db.ts';

export class ServiceError extends Error {
  readonly status: number;
  readonly code: string;
  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = 'ServiceError';
    this.status = status;
    this.code = code;
  }
}

export interface ReleaseRow {
  id: string;
  project_id: string;
  version: string;
  source_commit: string | null;
  state: ReleaseState;
  state_version: number;
  environment: 'mainnet' | 'fork';
  chain_id: number;
  manifest_json: string | null;
  manifest_digest: string | null;
  validation_json: string;
  registry: string | null;
  container: string | null;
  circuits: string | null;
  token_id: string | null;
  name: string | null;
  release_id: string | null;
  release_digest: string | null;
  plan_json: string | null;
  supersedes: string | null;
  superseded_by: string | null;
  created_at: number;
  updated_at: number;
  approved_at: number | null;
}

const db = (): Db => getDb();
const get = (id: string): ReleaseRow => {
  const r = db().prepare('SELECT * FROM releases WHERE id = ?').get(id) as ReleaseRow | undefined;
  if (!r) throw new ServiceError(404, 'NOT_FOUND', 'Release not found.');
  return r;
};
export const getRelease = get;

function logEvent(d: Db, releaseId: string, type: string, actor: string | null, from: string | null, to: string | null, data?: unknown) {
  d.prepare('INSERT INTO release_events (release_id, at, type, actor, from_state, to_state, data_json) VALUES (?,?,?,?,?,?,?)').run(
    releaseId,
    nowMs(),
    type,
    actor,
    from,
    to,
    data === undefined ? null : JSON.stringify(data),
  );
}

/** The only way release state changes. Illegal transitions throw; concurrent writers lose with STALE_VERSION. */
export function transition(d: Db, id: string, event: ReleaseEvent, actor: string | null, data?: unknown): ReleaseState {
  const r = d.prepare('SELECT state, state_version FROM releases WHERE id = ?').get(id) as { state: ReleaseState; state_version: number } | undefined;
  if (!r) throw new ServiceError(404, 'NOT_FOUND', 'Release not found.');
  let to: ReleaseState;
  try {
    to = nextState(r.state, event);
  } catch (e) {
    if (e instanceof TransitionError) throw new ServiceError(409, e.code, e.message);
    throw e;
  }
  const res = d
    .prepare('UPDATE releases SET state = ?, state_version = state_version + 1, updated_at = ? WHERE id = ? AND state = ? AND state_version = ?')
    .run(to, nowMs(), id, r.state, r.state_version);
  if (res.changes !== 1) throw new ServiceError(409, 'STALE_VERSION', 'The release changed while this action was running. Reload and try again.');
  logEvent(d, id, event, actor, r.state, to, data);
  return to;
}

// ------------------------------------------------------------------ projects / uploads

export function getOrCreateProject(name: string): string {
  const d = db();
  const ex = d.prepare('SELECT id FROM projects ORDER BY created_at LIMIT 1').get() as { id: string } | undefined;
  if (ex) {
    d.prepare('UPDATE projects SET name = ? WHERE id = ?').run(name, ex.id);
    return ex.id;
  }
  const id = 'prj_' + randomUUID().replace(/-/g, '').slice(0, 16);
  d.prepare('INSERT INTO projects (id, name, created_at) VALUES (?,?,?)').run(id, name, nowMs());
  return id;
}
export const projectName = (): string | null => (db().prepare('SELECT name FROM projects ORDER BY created_at LIMIT 1').get() as { name: string } | undefined)?.name ?? null;

export interface NewBuildInput {
  publisher: string;
  version: string;
  sourceCommit?: string | null;
  report: ValidationReport;
  actor: string;
}

export async function createReleaseFromBuild(input: NewBuildInput): Promise<ReleaseRow> {
  const cfg = appConfig();
  const pub = input.publisher.trim();
  if (pub.length < 1 || pub.length > 80) throw new ServiceError(400, 'INVALID_PUBLISHER', 'Publisher name must be 1–80 characters.');
  const verr = validateAppVersion(input.version);
  if (verr) throw new ServiceError(400, 'INVALID_VERSION', verr);
  if (input.sourceCommit) {
    const e = validateSourceCommit(input.sourceCommit);
    if (e) throw new ServiceError(400, 'INVALID_COMMIT', e);
  }
  const report = input.report;
  let manifest: Manifest | null = null;
  let digest: string | null = null;
  if (report.ok) {
    manifest = buildManifest({ report, chainId: cfg.chain.chainId, appVersion: input.version, sourceCommit: input.sourceCommit ?? null });
    digest = await manifestDigest(manifest);
  }
  const validation = {
    ok: report.ok,
    entryPath: report.entryPath,
    files: report.files,
    globalIssues: report.globalIssues,
    warnings: report.warnings,
    totals: report.totals,
    disclaimer: report.disclaimer,
  };
  const id = 'rel_' + randomUUID().replace(/-/g, '').slice(0, 20);
  const d = db();
  tx(d, () => {
    const projectId = getOrCreateProject(pub);
    const t = nowMs();
    d.prepare(
      `INSERT INTO releases (id, project_id, version, source_commit, state, environment, chain_id, manifest_json, manifest_digest, validation_json, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`,
    ).run(
      id,
      projectId,
      input.version,
      input.sourceCommit ?? null,
      'DRAFT',
      cfg.chain.environment,
      cfg.chain.chainId,
      manifest ? JSON.stringify(manifest) : null,
      digest,
      JSON.stringify(validation),
      t,
      t,
    );
    logEvent(d, id, 'CREATED', input.actor, null, 'DRAFT');
    transition(d, id, 'START_VALIDATION', input.actor);
    if (report.ok) {
      const ins = d.prepare('INSERT INTO release_files (release_id, path, size, sha256, content_type, bytes) VALUES (?,?,?,?,?,?)');
      for (const f of report.accepted) ins.run(id, f.path, f.size, f.sha256, f.contentType, f.bytes);
      transition(d, id, 'VALIDATION_PASSED', input.actor, { files: report.totals.acceptedFiles, bytes: report.totals.acceptedBytes, manifestDigest: digest });
    } else {
      transition(d, id, 'VALIDATION_FAILED', input.actor, { rejected: report.totals.rejectedFiles, globalIssues: report.globalIssues.map((g) => g.code) });
    }
  });
  return get(id);
}

// ------------------------------------------------------------------ reads

export function listReleases(): ReleaseRow[] {
  return db().prepare('SELECT * FROM releases ORDER BY created_at DESC').all() as unknown as ReleaseRow[];
}
export function currentRelease(): ReleaseRow | undefined {
  return db().prepare("SELECT * FROM releases WHERE state = 'APPROVED_CURRENT' ORDER BY approved_at DESC LIMIT 1").get() as ReleaseRow | undefined;
}
export interface TxRow {
  release_id: string;
  tx_id: string;
  seq: number;
  hash: string;
  phase: string;
  block_number: string | null;
  gas_used: string | null;
  explanation: string | null;
  submitted_at: number;
  observed_at: number | null;
}
export const txsOf = (id: string) => db().prepare('SELECT * FROM publication_txs WHERE release_id = ? ORDER BY seq, submitted_at').all(id) as unknown as TxRow[];
export interface RunRow {
  id: string;
  release_id: string;
  started_at: number;
  completed_at: number | null;
  verdict: string | null;
  reasons_json: string | null;
  independent: number;
  evidence_json: string | null;
}
export const runsOf = (id: string) => db().prepare('SELECT * FROM verification_runs WHERE release_id = ? ORDER BY started_at DESC').all(id) as unknown as RunRow[];
export const eventsOf = (id: string) =>
  db().prepare('SELECT * FROM release_events WHERE release_id = ? ORDER BY seq').all(id) as unknown as Array<{
    seq: number;
    at: number;
    type: string;
    actor: string | null;
    from_state: string | null;
    to_state: string | null;
    data_json: string | null;
  }>;
export const filesOf = (id: string) =>
  db().prepare('SELECT path, size, sha256, content_type FROM release_files WHERE release_id = ? ORDER BY path').all(id) as unknown as Array<{
    path: string;
    size: number;
    sha256: string;
    content_type: string;
  }>;
export const approvalOf = (id: string) =>
  db().prepare('SELECT * FROM approvals WHERE release_id = ?').get(id) as
    { id: string; release_id: string; approver: string; signature: string; claim_json: string; nonce: string; policy: string; created_at: number } | undefined;
export const latestRun = (id: string): RunRow | undefined => runsOf(id).find((r) => r.completed_at !== null);

// ------------------------------------------------------------------ preparation (container + plan)

export interface PrepareResult {
  ready: boolean;
  reason?: string;
  setup?: SetupQuote;
  state?: { name: string; container: string; circuits: string; owner: string; opened: boolean; activated: boolean };
  /** paths on chain that this release removes */
  overwrites?: string[];
  /** paths on chain whose content this release changes */
  replaces?: string[];
  plan?: PlanSummary;
  gasPriceWei?: string | null;
}
export interface PlanSummary {
  txCount: number;
  payloadBytes: number;
  estGas: number;
  gasModel: string;
  txs: Array<Pick<PlanTx, 'id' | 'label' | 'kind' | 'to' | 'data' | 'value' | 'path' | 'estGas'>>;
}

const summarize = (p: PublicationPlan): PlanSummary => ({
  txCount: p.totals.txCount,
  payloadBytes: p.totals.payloadBytes,
  estGas: p.totals.estGas,
  gasModel: p.gasModel,
  txs: p.txs.map((t) => ({ id: t.id, label: t.label, kind: t.kind, to: t.to, data: t.data, value: t.value, path: t.path, estGas: t.estGas })),
});

export async function setupQuote(circuitName: string, wallet: string): Promise<PrepareResult> {
  const cfg = appConfig().chain;
  const st = await readContainerState(cfg, circuitName).catch((e: Error) => {
    throw new ServiceError(400, 'CIRCUIT_NOT_FOUND', e.message.includes('Enter an X Layer') ? e.message : 'That circuit could not be read on this chain. Check the name and that it exists.');
  });
  const state = { name: st.name, container: st.container, circuits: st.circuits, owner: st.owner, opened: st.opened, activated: st.activated };
  if (!st.editorIsOwner(wallet)) return { ready: false, state, reason: `Only the circuit owner (${st.owner}) can publish to this container. The connected wallet is ${wallet}.` };
  if (!st.opened || !st.activated)
    return { ready: false, state, setup: await quoteSetup(cfg, st), reason: !st.opened ? 'The container is not opened yet.' : 'The on-chain name is not activated yet.' };
  return { ready: true, state };
}

/** For operators with no circuit yet: the first processor with mint capacity and the live cost of mint + tape-out. */
export async function circuitAcquisitionQuote(): Promise<CircuitAcquisitionQuote> {
  const cfg = appConfig().chain;
  const client = clientFor(cfg);
  const cpu = await findProcessorWithCapacity(cfg, client).catch(() => {
    throw new ServiceError(502, 'CHAIN_UNAVAILABLE', 'Could not read the TapeOut processors from X Layer right now. Try again shortly.');
  });
  if (cpu === null) throw new ServiceError(409, 'NO_CAPACITY', 'No existing TapeOut processor on this chain can mint a new transistor right now.');
  return quoteCircuitAcquisition(cfg, cpu, client);
}

/**
 * Which circuit a confirmed tape-out created. The server re-reads the receipt from the chain instead of trusting the
 * browser, and only accepts a successful tape-out on that processor authored by the signed-in operator.
 */
export async function circuitFromTapeout(hash: string, cpuNumber: string, operator: string): Promise<{ name: string }> {
  if (!/^0x[0-9a-fA-F]{64}$/.test(hash) || !/^(0|[1-9][0-9]{0,5})$/.test(cpuNumber)) throw new ServiceError(400, 'BAD_REQUEST', 'A transaction hash and processor number are required.');
  const cfg = appConfig().chain;
  const client = clientFor(cfg);
  const receipt = await client.getTransactionReceipt({ hash: hash as `0x${string}` }).catch(() => null);
  if (!receipt) throw new ServiceError(404, 'TX_NOT_FOUND', 'That transaction is not mined on this chain yet. Wait for it to confirm, then try again.');
  if (receipt.status !== 'success') throw new ServiceError(409, 'TX_REVERTED', 'That tape-out transaction reverted, so no circuit was created.');
  const quote = await quoteCircuitAcquisition(cfg, BigInt(cpuNumber), client);
  const found = circuitFromTapeoutLogs(receipt.logs, quote.circuits, operator, BigInt(cpuNumber));
  if (!found) throw new ServiceError(409, 'NO_CIRCUIT', 'That transaction did not tape out a circuit for the signed-in wallet on this processor.');
  return { name: found.name };
}

export async function prepareRelease(id: string, circuitName: string, wallet: string, actor: string): Promise<PrepareResult> {
  const cfg = appConfig().chain;
  const rel = get(id);
  if (rel.state === 'PUBLICATION_FAILED') tx(db(), () => transition(db(), id, 'RETRY_PUBLICATION', actor));
  const r = get(id);
  if (r.state !== 'VALIDATED' && r.state !== 'AWAITING_PUBLICATION')
    throw new ServiceError(409, 'ILLEGAL_TRANSITION', `Release is ${r.state}; the container can only be chosen before publication starts.`);
  const q = await setupQuote(circuitName, wallet);
  if (!q.ready || !q.state) return q;
  // Never write into a container that holds an approved release, current or superseded: recovery links for it may already be
  // shared, and they would stop matching the moment the first file is replaced (audit 2026-12-01, finding 2; review 2026-12-03:
  // a shared link must keep opening while its release's files stay on chain, so Fallback itself must never change them).
  const live = db()
    .prepare("SELECT id, version, state FROM releases WHERE state IN ('APPROVED_CURRENT','SUPERSEDED') AND lower(container) = ? AND id != ?")
    .get(q.state.container.toLowerCase(), id) as { id: string; version: string; state: string } | undefined;
  if (live)
    throw new ServiceError(
      409,
      'CONTAINER_IN_USE',
      live.state === 'APPROVED_CURRENT'
        ? `${q.state.name} holds the current approved release (version ${live.version}). Publishing here would change the files its recovery link checks before this release is approved. Choose a different circuit for this release.`
        : `${q.state.name} holds an earlier approved release (version ${live.version}) whose recovery links may already be shared. Publishing here would make those links stop opening. Choose a different circuit for this release.`,
    );
  const manifest = JSON.parse(r.manifest_json!) as Manifest;
  const digest = r.manifest_digest!;
  const { digest: relDigest, releaseId } = await releaseDigest({
    chainId: cfg.chainId,
    registry: cfg.registry,
    container: q.state.container,
    circuits: q.state.circuits,
    tokenId: q.state.name.split('.')[0]!,
    manifestDigest: digest,
  });
  const dup = db().prepare('SELECT id FROM releases WHERE release_id = ? AND id != ?').get(releaseId, id) as { id: string } | undefined;
  if (dup) throw new ServiceError(409, 'DUPLICATE_RELEASE', 'This exact build is already prepared for this container in another release record. Open that release instead.');

  const files = db().prepare('SELECT path, size, sha256, content_type, bytes FROM release_files WHERE release_id = ?').all(id) as unknown as Array<{
    path: string;
    sha256: string;
    content_type: string;
    bytes: Uint8Array;
  }>;
  const publishFiles: PublishFile[] = files.map((f) => ({ path: f.path, bytes: new Uint8Array(f.bytes), contentType: f.content_type, sha256: f.sha256 }));
  // What is already in the container decides which files get replaced or removed. If it cannot be read reliably, stop:
  // guessing "empty" would plan without the deletions and spend fees on a release that cannot verify (audit finding 8).
  // Transient node errors and timeouts are retried (3 attempts, with backoff) before giving up.
  let onChain: Awaited<ReturnType<typeof readChainPaths>> | null = null;
  for (let attempt = 0; attempt < 3 && !onChain; attempt++) {
    try {
      onChain = await readChainPaths(q.state.container);
    } catch {
      if (attempt < 2) await new Promise((r) => setTimeout(r, 1500 * (attempt + 1)));
    }
  }
  if (!onChain) {
    throw new ServiceError(
      503,
      'CHAIN_READ_FAILED',
      'The container’s current files could not be read from the chain, so a safe publication plan cannot be made. Nothing was changed. Try again shortly.',
    );
  }
  const stale = onChain.paths.filter((p) => !publishFiles.some((f) => f.path === p) && p !== MANIFEST_PATH);
  const replaced = publishFiles
    .filter((f) => {
      const st = onChain.states.get(f.path);
      return !!st && st.sha256 !== f.sha256.toLowerCase();
    })
    .map((f) => f.path);
  const plan = await buildPublicationPlan({
    chainId: cfg.chainId,
    registry: cfg.registry as `0x${string}`,
    container: q.state.container as `0x${string}`,
    files: publishFiles,
    manifest,
    removePaths: stale,
  });

  tx(db(), () => {
    db()
      .prepare('UPDATE releases SET registry=?, container=?, circuits=?, token_id=?, name=?, release_id=?, release_digest=?, plan_json=?, updated_at=? WHERE id=?')
      .run(
        cfg.registry.toLowerCase(),
        q.state!.container.toLowerCase(),
        q.state!.circuits.toLowerCase(),
        q.state!.name.split('.')[0]!,
        q.state!.name,
        releaseId,
        relDigest,
        JSON.stringify(plan),
        nowMs(),
        id,
      );
    if (get(id).state === 'VALIDATED') transition(db(), id, 'PREPARE_PUBLICATION', actor, { name: q.state!.name, container: q.state!.container, txCount: plan.totals.txCount });
  });
  const gasPrice = await clientFor(cfg)
    .getGasPrice()
    .catch(() => null);
  return { ...q, ready: true, overwrites: stale, replaces: replaced, plan: summarize(plan), gasPriceWei: gasPrice === null ? null : gasPrice.toString() };
}

async function readChainPaths(container: string): Promise<{ paths: string[]; states: Map<string, ChainFileState>; fallback: string | null }> {
  const cfg = appConfig().chain;
  const c = clientFor(cfg);
  const count = Number(await c.readContract({ address: cfg.registry, abi: registryAbi, functionName: 'pathCount', args: [container as `0x${string}`] }));
  const paths: string[] = [];
  for (let from = 0; from < count; from += 100)
    paths.push(
      ...((await c.readContract({
        address: cfg.registry,
        abi: registryAbi,
        functionName: 'pathsRange',
        args: [container as `0x${string}`, BigInt(from), BigInt(Math.min(100, count - from))],
      })) as string[]),
    );
  const states = new Map<string, ChainFileState>();
  for (const p of paths) {
    const r = (await c.readContract({ address: cfg.registry, abi: registryAbi, functionName: 'fileInfo', args: [container as `0x${string}`, p] })) as readonly [
      number,
      string,
      `0x${string}`,
      number,
      bigint,
    ];
    states.set(p, { size: Number(r[0]), sha256: r[2].toLowerCase(), chunkCount: Number(r[4]) });
  }
  const fb = (await c.readContract({ address: cfg.registry, abi: registryAbi, functionName: 'fallbackPath', args: [container as `0x${string}`] })) as string;
  return { paths, states, fallback: fb || null };
}

export function planOf(rel: ReleaseRow): PublicationPlan {
  if (!rel.plan_json) throw new ServiceError(409, 'NO_PLAN', 'This release has no publication plan yet. Choose the container first.');
  return JSON.parse(rel.plan_json) as PublicationPlan;
}

/** What still has to be signed, computed from CHAIN state (supports resume after reloads and partial uploads). */
export async function remainingPlan(id: string): Promise<{ remaining: PlanSummary['txs']; total: number; onChainFiles: number }> {
  const rel = get(id);
  const plan = planOf(rel);
  const manifest = JSON.parse(rel.manifest_json!) as Manifest;
  const chain = await readChainPaths(plan.container);
  const rest = remainingTransactions(plan, chain.states, chain.fallback, manifest.fallbackPath);
  return {
    remaining: rest.map((t) => ({ id: t.id, label: t.label, kind: t.kind, to: t.to, data: t.data, value: t.value, path: t.path, estGas: t.estGas })),
    total: plan.txs.length,
    onChainFiles: chain.paths.length,
  };
}

// ------------------------------------------------------------------ publication tracking

export function recordTransaction(id: string, txId: string, hash: string, actor: string): void {
  if (!/^0x[0-9a-fA-F]{64}$/.test(hash)) throw new ServiceError(400, 'INVALID_HASH', 'Transaction hash is malformed.');
  const rel = get(id);
  const plan = planOf(rel);
  const idx = plan.txs.findIndex((t) => t.id === txId);
  if (idx < 0) throw new ServiceError(400, 'UNKNOWN_TX', 'That transaction is not part of this release’s plan.');
  tx(db(), () => {
    const state = get(id).state;
    if (state === 'AWAITING_PUBLICATION') transition(db(), id, 'PUBLISH_SUBMITTED', actor, { firstTx: hash });
    else if (state !== 'PUBLISHING') throw new ServiceError(409, 'ILLEGAL_TRANSITION', `Release is ${state}; transactions can only be recorded while publishing.`);
    db().prepare('INSERT OR IGNORE INTO publication_txs (release_id, tx_id, seq, hash, phase, submitted_at) VALUES (?,?,?,?,?,?)').run(id, txId, idx, hash.toLowerCase(), 'submitted', nowMs());
    logEvent(db(), id, 'TX_SUBMITTED', actor, null, null, { txId, hash });
  });
}

export interface PublicationStatus {
  phase: 'not_started' | 'pending' | 'confirmed' | 'failed' | 'unknown';
  detail: string;
  txs: Array<{ txId: string; hash: string; phase: string; explanation: string | null; block: string | null }>;
  remaining: number | null;
}

export async function observePublication(id: string, actor = 'system'): Promise<PublicationStatus> {
  const cfg = appConfig().chain;
  const rel = get(id);
  const rows = txsOf(id);
  const client = clientFor(cfg);
  const policy = DEFAULT_POLICY[cfg.environment];
  const head = await client.getBlockNumber().catch(() => null);
  // latest submission per plan tx
  const latest = new Map<string, TxRow>();
  for (const r of rows) {
    const p = latest.get(r.tx_id);
    if (!p || r.submitted_at >= p.submitted_at) latest.set(r.tx_id, r);
  }
  const phases: string[] = [];
  for (const r of latest.values()) {
    let obs: Parameters<typeof classifyTransaction>[0];
    try {
      const receipt = await client.getTransactionReceipt({ hash: r.hash as `0x${string}` }).catch(() => null);
      let known = !!receipt;
      if (!receipt) known = !!(await client.getTransaction({ hash: r.hash as `0x${string}` }).catch(() => null));
      let canon: string | null = null;
      if (receipt) canon = (await client.getBlock({ blockNumber: receipt.blockNumber }).catch(() => null))?.hash ?? null;
      obs = { known, receipt: receipt ? { status: receipt.status, blockNumber: receipt.blockNumber, blockHash: receipt.blockHash } : null, headBlock: head, canonicalHashAtReceiptBlock: canon };
    } catch (e) {
      obs = { known: false, receipt: null, headBlock: head, canonicalHashAtReceiptBlock: null, rpcError: (e as Error).message };
    }
    const st = classifyTransaction(obs, policy);
    phases.push(st.phase);
    db()
      .prepare('UPDATE publication_txs SET phase=?, block_number=?, explanation=?, observed_at=? WHERE release_id=? AND tx_id=? AND hash=?')
      .run(st.phase, st.blockNumber?.toString() ?? null, st.explanation, nowMs(), id, r.tx_id, r.hash);
  }
  const agg = aggregatePublication(phases as never, latest.size);
  let remaining: number | null = null;
  if (rel.state === 'PUBLISHING') {
    if (agg.phase === 'failed') {
      tx(db(), () => transition(db(), id, 'PUBLISH_FAILED', actor, { detail: agg.detail }));
    } else if (agg.phase === 'confirmed') {
      remaining = (await remainingPlan(id)).remaining.length;
      if (remaining === 0) tx(db(), () => transition(db(), id, 'PUBLISH_CONFIRMED', actor, { transactions: latest.size }));
    }
  }
  const fresh = txsOf(id);
  return { phase: agg.phase, detail: agg.detail, remaining, txs: fresh.map((r) => ({ txId: r.tx_id, hash: r.hash, phase: r.phase, explanation: r.explanation, block: r.block_number })) };
}

// ------------------------------------------------------------------ independent verification

const STALE_VERIFYING_MS = 3 * 60 * 1000;

export async function runVerification(id: string, actor: string): Promise<VerificationEvidence> {
  const cfg = appConfig().chain;
  const d = db();
  const runId = 'run_' + randomUUID().replace(/-/g, '').slice(0, 16);
  tx(d, () => {
    const r = get(id);
    if (r.state === 'VERIFYING') {
      const open = d.prepare('SELECT started_at FROM verification_runs WHERE release_id = ? AND completed_at IS NULL ORDER BY started_at DESC LIMIT 1').get(id) as { started_at: number } | undefined;
      if (open && nowMs() - open.started_at < STALE_VERIFYING_MS) throw new ServiceError(409, 'VERIFICATION_IN_PROGRESS', 'A verification run is already in progress.');
      // an abandoned run (process died): close it as inconclusive, then allow a fresh one
      d.prepare("UPDATE verification_runs SET completed_at=?, verdict='INCONCLUSIVE', reasons_json='[\"UNKNOWN\"]' WHERE release_id=? AND completed_at IS NULL").run(nowMs(), id);
      d.prepare("UPDATE releases SET state='VERIFICATION_INCONCLUSIVE', state_version=state_version+1 WHERE id=?").run(id);
      logEvent(d, id, 'VERIFY_ABANDONED', actor, 'VERIFYING', 'VERIFICATION_INCONCLUSIVE');
    }
    transition(d, id, 'VERIFY_STARTED', actor);
    d.prepare('INSERT INTO verification_runs (id, release_id, started_at, independent) VALUES (?,?,?,1)').run(runId, id, nowMs());
  });
  const rel = get(id);
  const manifest = JSON.parse(rel.manifest_json!) as Manifest;
  let ev: VerificationEvidence;
  try {
    ev = await verifyRelease(
      { chainId: rel.chain_id, registry: rel.registry!, container: rel.container!, circuits: rel.circuits!, tokenId: rel.token_id!, name: rel.name!, manifestDigest: rel.manifest_digest!, manifest },
      { config: cfg, crossCheck: viemCrossCheck(cfg.rpcs[cfg.rpcs.length - 1]!) },
    );
  } catch (e) {
    ev = {
      schema: 'fallback.verification/1',
      environment: cfg.environment,
      environmentLabel: '',
      chainId: cfg.chainId,
      startedAt: new Date().toISOString(),
      completedAt: new Date().toISOString(),
      durationMs: 0,
      independent: true,
      readPath: 'n/a',
      nodes: [],
      pinnedBlock: null,
      safeBlock: null,
      finality: 'unknown',
      identity: null,
      implementations: { registry: null, binding: null, factory: null },
      verdict: 'INCONCLUSIVE',
      reasons: ['UNKNOWN'],
      messages: [(e as Error).message],
      manifest: { expectedDigest: rel.manifest_digest!, observedDigest: null, digestMatches: null, fallbackPath: { expected: null, observed: null, matches: null } },
      compare: null,
      observedPaths: [],
      crossCheck: { performed: false, agrees: null },
      manifestFromChain: null,
    };
  }
  // Finality is about the PUBLICATION, not the read pin. The verifier pins reads at head-2, which is never behind the
  // "safe" block on chains whose safe tag lags more than two blocks (X Layer's safe block is ~87 behind head), so the
  // verifier's own pinnedBlock<=safeBlock check always reads "unconfirmed". Recompute from the release's own transactions.
  const pubBlocks = txsOf(id)
    .map((t) => t.block_number)
    .filter((b): b is string => b != null)
    .map((b) => Number(BigInt(b)));
  const latestPub = pubBlocks.length ? Math.max(...pubBlocks) : null;
  if (ev.safeBlock != null && latestPub != null) ev.finality = latestPub <= ev.safeBlock ? 'safe' : 'unconfirmed';
  tx(d, () => {
    d.prepare('UPDATE verification_runs SET completed_at=?, verdict=?, reasons_json=?, evidence_json=? WHERE id=?').run(
      nowMs(),
      ev.verdict,
      JSON.stringify(ev.reasons),
      JSON.stringify(ev, (_, v) => (typeof v === 'bigint' ? v.toString() : v)),
      runId,
    );
    const event: ReleaseEvent = ev.verdict === 'MATCH' ? 'VERIFY_MATCH' : ev.verdict === 'DIFFERENT' ? 'VERIFY_DIFFERENT' : ev.verdict === 'PARTIAL' ? 'VERIFY_PARTIAL' : 'VERIFY_INCONCLUSIVE';
    transition(d, id, event, actor, { runId, verdict: ev.verdict, reasons: ev.reasons, pinnedBlock: ev.pinnedBlock });
  });
  return ev;
}

export function verificationFacts(rel: ReleaseRow, run: RunRow | undefined): VerificationFacts | null {
  if (!run?.evidence_json || !run.completed_at) return null;
  const ev = JSON.parse(run.evidence_json) as VerificationEvidence;
  return {
    verdict: ev.verdict as VerificationFacts['verdict'],
    checkedManifestDigest: ev.manifest.observedDigest ?? '',
    checkedContainer: ev.identity?.container ?? '',
    checkedChainId: ev.chainId,
    checkedRegistry: ev.identity?.registry ?? '',
    completedAt: run.completed_at,
    independent: ev.independent === true,
    environment: ev.environment,
    // the guard below additionally requires `safe` finality on mainnet
  };
}

// ------------------------------------------------------------------ approval

export interface ChallengeResult {
  releaseId: string;
  nonce: string;
  message: string;
  claim: ApprovalClaim;
  expiresAt: number;
  blockers: string[];
}
const CHALLENGE_TTL_MS = 10 * 60 * 1000;

export function approvalBlockersFor(id: string): string[] {
  const rel = get(id);
  const run = latestRun(id);
  const facts = verificationFacts(rel, run);
  const blockers = approvalBlockers(
    { state: rel.state, manifestDigest: rel.manifest_digest ?? '', container: rel.container ?? '', chainId: rel.chain_id, registry: rel.registry ?? '', environment: rel.environment },
    facts,
    nowMs(),
  );
  if (facts && rel.environment === 'mainnet') {
    const ev = JSON.parse(run!.evidence_json!) as VerificationEvidence;
    if (ev.finality !== 'safe') {
      const blocks = txsOf(id)
        .map((t) => t.block_number)
        .filter((b): b is string => b != null)
        .map((b) => Number(BigInt(b)));
      const latestPub = blocks.length ? Math.max(...blocks) : null;
      blockers.push(
        `The release's files were published at block ${latestPub ?? 'unknown'}, which is not yet behind the "safe" block ${ev.safeBlock ?? 'unknown'} (X Layer can still rewrite its newest blocks). Approval waits for finality — usually a few minutes. Re-verify to check again.`,
      );
    }
  }
  return blockers;
}

export function createApprovalChallenge(id: string, actor: string): ChallengeResult {
  const rel = get(id);
  const blockers = approvalBlockersFor(id);
  if (blockers.length) throw new ServiceError(409, 'APPROVAL_BLOCKED', blockers.join(' '));
  const claim: ApprovalClaim = {
    releaseId: rel.release_id!,
    manifestDigest: rel.manifest_digest!,
    chainId: rel.chain_id,
    registry: rel.registry!,
    container: rel.container!,
    circuits: rel.circuits!,
    tokenId: rel.token_id!,
    version: rel.version,
    nonce: newNonce(),
    issuedAt: new Date().toISOString(),
  };
  const t = nowMs();
  db()
    .prepare('INSERT INTO approval_challenges (nonce, release_id, claim_json, created_at, expires_at) VALUES (?,?,?,?,?)')
    .run(claim.nonce, id, JSON.stringify(claim), t, t + CHALLENGE_TTL_MS);
  void actor;
  return { releaseId: id, nonce: claim.nonce, message: approvalMessage(claim), claim, expiresAt: t + CHALLENGE_TTL_MS, blockers: [] };
}

export interface ApproveResult {
  release: ReleaseRow;
  supersededId: string | null;
  recoveryUrl: string;
}

export async function approveRelease(id: string, nonce: string, signature: `0x${string}`, actor: `0x${string}`): Promise<ApproveResult> {
  const app = appConfig();
  if (!app.operatorAddress) throw new ServiceError(500, 'NOT_CONFIGURED', 'FALLBACK_OPERATOR_ADDRESS is not set.');
  const d = db();
  const ch = d.prepare('SELECT * FROM approval_challenges WHERE nonce = ?').get(nonce) as { nonce: string; release_id: string; claim_json: string; expires_at: number; used: number } | undefined;
  if (!ch || ch.release_id !== id) throw new ServiceError(400, 'UNKNOWN_CHALLENGE', 'This approval request is unknown or belongs to another release.');
  if (ch.used) throw new ServiceError(409, 'REPLAYED', 'This approval request was already used.');
  if (nowMs() > ch.expires_at) throw new ServiceError(410, 'EXPIRED', 'This approval request expired. Start again.');
  const claim = JSON.parse(ch.claim_json) as ApprovalClaim;
  const check = await verifyApproval(claim, signature, app.operatorAddress, { requireFresh: true });
  if (!check.ok) throw new ServiceError(403, 'BAD_APPROVAL', check.detail);
  if (getAddress(actor) !== check.signer) throw new ServiceError(403, 'BAD_APPROVAL', 'The signer is not the signed-in operator.');

  let supersededId: string | null = null;
  tx(d, () => {
    // everything is re-checked INSIDE the transaction: concurrent approvals cannot both pass
    const rel = get(id);
    if (rel.manifest_digest !== claim.manifestDigest || rel.release_id !== claim.releaseId || rel.container?.toLowerCase() !== claim.container.toLowerCase())
      throw new ServiceError(409, 'IDENTITY_CHANGED', 'The release identity changed after the approval request.');
    const blockers = approvalBlockersFor(id);
    if (blockers.length) throw new ServiceError(409, 'APPROVAL_BLOCKED', blockers.join(' '));
    const used = d.prepare('UPDATE approval_challenges SET used = 1 WHERE nonce = ? AND used = 0').run(nonce);
    if (used.changes !== 1) throw new ServiceError(409, 'REPLAYED', 'This approval request was already used.');
    const prev = d.prepare("SELECT id FROM releases WHERE project_id = ? AND state = 'APPROVED_CURRENT' AND id != ?").get(rel.project_id, id) as { id: string } | undefined;
    if (prev) {
      transition(d, prev.id, 'SUPERSEDE', check.signer, { by: id });
      d.prepare('UPDATE releases SET superseded_by = ? WHERE id = ?').run(id, prev.id);
      d.prepare('UPDATE releases SET supersedes = ? WHERE id = ?').run(prev.id, id);
      supersededId = prev.id;
    }
    transition(d, id, 'APPROVE', check.signer, { nonce, approver: check.signer });
    d.prepare('UPDATE releases SET approved_at = ? WHERE id = ?').run(nowMs(), id);
    d.prepare('INSERT INTO approvals (id, release_id, approver, signature, claim_json, nonce, policy, created_at) VALUES (?,?,?,?,?,?,?,?)').run(
      'apr_' + randomUUID().replace(/-/g, '').slice(0, 16),
      id,
      check.signer,
      signature,
      ch.claim_json,
      nonce,
      APPROVAL_POLICY,
      nowMs(),
    );
  });
  return { release: get(id), supersededId, recoveryUrl: recoveryUrlFor(id) };
}

export function rejectApproval(id: string, actor: string, reason: string) {
  tx(db(), () => transition(db(), id, 'REJECT_APPROVAL', actor, { reason }));
}

// ------------------------------------------------------------------ recovery link

export function recoveryPayloadFor(id: string): RecoveryPayload {
  const app = appConfig();
  const rel = get(id);
  const ap = approvalOf(id);
  if (!ap || (rel.state !== 'APPROVED_CURRENT' && rel.state !== 'SUPERSEDED')) throw new ServiceError(409, 'NOT_APPROVED', 'A recovery link exists only for an approved release.');
  const claim = JSON.parse(ap.claim_json) as ApprovalClaim;
  const project = db().prepare('SELECT name FROM projects WHERE id = ?').get(rel.project_id) as { name: string };
  const payload: RecoveryPayload = {
    v: 1,
    env: rel.environment,
    chainId: rel.chain_id,
    registry: claim.registry,
    container: claim.container,
    circuits: claim.circuits,
    tokenId: claim.tokenId,
    name: rel.name!,
    releaseId: claim.releaseId,
    manifestDigest: claim.manifestDigest,
    version: claim.version,
    publisher: project.name,
    approver: getAddress(ap.approver),
    nonce: claim.nonce,
    issuedAt: claim.issuedAt,
    signature: ap.signature,
  };
  // sanity: round-trips through the same decoder the visitor uses
  const dec = decodeRecoveryPayload(encodeRecoveryPayload(payload));
  if (!dec.ok) throw new ServiceError(500, 'LINK_INVALID', dec.reason);
  void app;
  return payload;
}
export const recoveryUrlFor = (id: string): string => buildRecoveryUrl(appConfig().recoveryOrigin, recoveryPayloadFor(id));
