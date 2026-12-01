// P1: Controlled Recovery Drill. A harmless TEST FIXTURE stands in for the "ordinary origin": it can serve the approved
// bytes, a slightly altered copy, or be offline. We then (1) probe it over real HTTP and compare with the manifest
// (origin comparison), and (2) run the independent chain verification. Everything shown is measured from those two real
// checks; the alteration is labelled a simulated, controlled change, never an attack. A drill never changes any release's state.
import { randomUUID } from 'node:crypto';
import { sha256Prefixed, type Manifest } from '@fallback/core';
import { verifyRelease, viemCrossCheck, type VerificationEvidence } from '@fallback/chain';
import { appConfig } from './config.ts';
import { getDb, nowMs } from './db.ts';
import { getRelease, ServiceError, type ReleaseRow } from './service.ts';

export type DrillMode = 'normal' | 'altered' | 'down';
export interface OriginFile {
  path: string;
  result: 'MATCH' | 'HASH_MISMATCH' | 'UNREACHABLE';
  observedSha256?: string;
  status?: number;
}
export interface OriginProbe {
  verdict: 'MATCH' | 'DIFFERENT' | 'UNREACHABLE';
  files: OriginFile[];
  differing: number;
  unreachable: number;
  probedBase: string;
}
export interface DrillEvent {
  at: number;
  label: string;
  kind: 'control' | 'observation';
}
export interface DrillResult {
  id: string;
  releaseId: string;
  mode: DrillMode;
  startedAt: number;
  completedAt: number;
  origin: OriginProbe;
  recovery: { verdict: string; reasons: string[]; verified: number; expected: number; pinnedBlock: number | null; messages: string[] };
  events: DrillEvent[];
}

const db = () => getDb();

export function drillEligible(r: ReleaseRow): boolean {
  return ['VERIFIED_READY', 'APPROVED_CURRENT', 'SUPERSEDED'].includes(r.state) && !!r.manifest_json;
}
export function eligibleReleases(): ReleaseRow[] {
  return (db().prepare("SELECT * FROM releases WHERE state IN ('VERIFIED_READY','APPROVED_CURRENT','SUPERSEDED') ORDER BY created_at DESC").all() as unknown as ReleaseRow[]).filter(drillEligible);
}

export function fixtureMode(releaseId: string): DrillMode | null {
  return (db().prepare('SELECT mode FROM drill_fixture WHERE release_id = ?').get(releaseId) as { mode: DrillMode } | undefined)?.mode ?? null;
}
function setFixtureMode(releaseId: string, mode: DrillMode) {
  db()
    .prepare('INSERT INTO drill_fixture (release_id, mode, updated_at) VALUES (?,?,?) ON CONFLICT(release_id) DO UPDATE SET mode = excluded.mode, updated_at = excluded.updated_at')
    .run(releaseId, mode, nowMs());
}

/** What the fixture serves for a path in a given mode. Returns null for 404 or "down". */
export function fixtureBody(releaseId: string, path: string): { bytes: Uint8Array; contentType: string; mode: DrillMode } | 'down' | null {
  const mode = fixtureMode(releaseId);
  if (!mode) return null;
  if (mode === 'down') return 'down';
  const row = db().prepare('SELECT bytes, content_type FROM release_files WHERE release_id = ? AND path = ?').get(releaseId, path) as { bytes: Uint8Array; content_type: string } | undefined;
  if (!row) return null;
  let bytes = new Uint8Array(row.bytes);
  if (mode === 'altered') {
    const enc = new TextEncoder();
    if (path.endsWith('.html')) bytes = concat(enc.encode('<!-- CONTROLLED TEST ALTERATION: simulated change, not a real attack -->\n'), bytes);
    else if (path.endsWith('.js') || path.endsWith('.css')) bytes = concat(bytes, enc.encode('\n/* controlled test alteration */'));
  }
  return { bytes, contentType: row.content_type, mode };
}
const concat = (a: Uint8Array, b: Uint8Array) => {
  const o = new Uint8Array(a.length + b.length);
  o.set(a, 0);
  o.set(b, a.length);
  return o;
};

export async function probeOrigin(base: string, releaseId: string, manifest: Manifest): Promise<OriginProbe> {
  const files: OriginFile[] = [];
  for (const f of manifest.files) {
    try {
      const r = await fetch(`${base}/drill-fixture/${releaseId}/${f.path.split('/').map(encodeURIComponent).join('/')}`, { cache: 'no-store', signal: AbortSignal.timeout(8000) });
      if (!r.ok) {
        files.push({ path: f.path, result: 'UNREACHABLE', status: r.status });
        continue;
      }
      const sha = await sha256Prefixed(new Uint8Array(await r.arrayBuffer()));
      files.push({ path: f.path, result: sha === f.sha256 ? 'MATCH' : 'HASH_MISMATCH', observedSha256: sha, status: r.status });
    } catch {
      files.push({ path: f.path, result: 'UNREACHABLE' });
    }
  }
  const differing = files.filter((x) => x.result === 'HASH_MISMATCH').length;
  const unreachable = files.filter((x) => x.result === 'UNREACHABLE').length;
  return { verdict: unreachable === files.length ? 'UNREACHABLE' : differing + unreachable > 0 ? 'DIFFERENT' : 'MATCH', files, differing, unreachable, probedBase: base };
}

export async function runDrill(releaseId: string, mode: DrillMode, actor: string): Promise<DrillResult> {
  if (!['normal', 'altered', 'down'].includes(mode)) throw new ServiceError(400, 'BAD_MODE', 'Unknown fixture mode.');
  const rel = getRelease(releaseId);
  if (!drillEligible(rel)) throw new ServiceError(409, 'NOT_ELIGIBLE', 'A drill needs a verified or approved release.');
  const cfg = appConfig();
  const manifest = JSON.parse(rel.manifest_json!) as Manifest;
  const events: DrillEvent[] = [];
  const ev = (label: string, kind: DrillEvent['kind']) => events.push({ at: nowMs(), label, kind });
  const id = 'drl_' + randomUUID().replace(/-/g, '').slice(0, 16);
  const started = nowMs();
  db().prepare('INSERT INTO drill_runs (id, release_id, mode, started_at) VALUES (?,?,?,?)').run(id, releaseId, mode, started);

  ev(`Controlled test started for release ${rel.version}. No real site is affected.`, 'control');
  setFixtureMode(releaseId, mode);
  ev(
    mode === 'normal'
      ? 'Test fixture set to serve the approved files unchanged.'
      : mode === 'altered'
        ? 'Test fixture set to serve a slightly altered copy (simulated change).'
        : 'Test fixture set to offline (simulated outage).',
    'control',
  );

  const base = (process.env.FALLBACK_DRILL_PROBE_BASE ?? cfg.operatorOrigin).replace(/\/+$/, '');
  const origin = await probeOrigin(base, releaseId, manifest);
  ev(
    origin.verdict === 'MATCH'
      ? `Ordinary-origin fixture returned the approved bytes for all ${origin.files.length} files.`
      : origin.verdict === 'UNREACHABLE'
        ? 'Ordinary-origin fixture did not respond.'
        : `Ordinary-origin fixture returned different bytes for ${origin.differing} of ${origin.files.length} files.`,
    'observation',
  );

  let evd: VerificationEvidence;
  try {
    evd = await verifyRelease(
      { chainId: rel.chain_id, registry: rel.registry!, container: rel.container!, circuits: rel.circuits!, tokenId: rel.token_id!, name: rel.name!, manifestDigest: rel.manifest_digest! },
      { config: cfg.chain, crossCheck: viemCrossCheck(cfg.chain.rpcs[cfg.chain.rpcs.length - 1]!) },
    );
  } catch (e) {
    throw new ServiceError(502, 'VERIFY_FAILED', (e as Error).message);
  }
  ev(
    evd.verdict === 'MATCH'
      ? `Independent recovery check read the recorded release from the chain at block ${evd.pinnedBlock}: ${evd.compare?.verifiedFiles}/${evd.compare?.expectedFiles} files match.`
      : `Independent recovery check could not confirm the release (${evd.verdict}).`,
    'observation',
  );
  ev('Controlled test finished.', 'control');

  const result: DrillResult = {
    id,
    releaseId,
    mode,
    startedAt: started,
    completedAt: nowMs(),
    origin,
    events,
    recovery: {
      verdict: evd.verdict,
      reasons: evd.reasons,
      verified: evd.compare?.verifiedFiles ?? 0,
      expected: evd.compare?.expectedFiles ?? manifest.files.length,
      pinnedBlock: evd.pinnedBlock,
      messages: evd.messages,
    },
  };
  db()
    .prepare('UPDATE drill_runs SET completed_at=?, origin_json=?, recovery_json=?, events_json=? WHERE id=?')
    .run(result.completedAt, JSON.stringify(origin), JSON.stringify(result.recovery), JSON.stringify(events), id);
  void actor;
  return result;
}

export function lastDrill(releaseId: string): DrillResult | null {
  const r = db().prepare('SELECT * FROM drill_runs WHERE release_id = ? AND completed_at IS NOT NULL ORDER BY started_at DESC LIMIT 1').get(releaseId) as
    { id: string; release_id: string; mode: DrillMode; started_at: number; completed_at: number; origin_json: string; recovery_json: string; events_json: string } | undefined;
  return r
    ? {
        id: r.id,
        releaseId: r.release_id,
        mode: r.mode,
        startedAt: r.started_at,
        completedAt: r.completed_at,
        origin: JSON.parse(r.origin_json),
        recovery: JSON.parse(r.recovery_json),
        events: JSON.parse(r.events_json),
      }
    : null;
}
