import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { appConfig } from './config.ts';

// SQLite via node:sqlite (DECISIONS D-007). Integrity lives here, not in the UI:
//  * release state changes are compare-and-swap on (id, state, state_version)
//  * one approval per release, unique approval nonces, one current release per project (partial unique index)
//  * foreign keys on; every state transition is also appended to release_events (append-only, never updated)
const MIGRATIONS: Array<{ id: number; sql: string }> = [
  {
    id: 1,
    sql: `
CREATE TABLE projects (
  id TEXT PRIMARY KEY, name TEXT NOT NULL, created_at INTEGER NOT NULL
);
CREATE TABLE releases (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL REFERENCES projects(id),
  version TEXT NOT NULL,
  source_commit TEXT,
  state TEXT NOT NULL,
  state_version INTEGER NOT NULL DEFAULT 0,
  environment TEXT NOT NULL CHECK (environment IN ('mainnet','fork')),
  chain_id INTEGER NOT NULL,
  manifest_json TEXT,
  manifest_digest TEXT,
  validation_json TEXT NOT NULL,
  registry TEXT, container TEXT, circuits TEXT, token_id TEXT, name TEXT,
  release_id TEXT UNIQUE,
  release_digest TEXT,
  plan_json TEXT,
  supersedes TEXT REFERENCES releases(id),
  superseded_by TEXT REFERENCES releases(id),
  created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL, approved_at INTEGER
);
CREATE UNIQUE INDEX one_current_release_per_project ON releases(project_id) WHERE state = 'APPROVED_CURRENT';
CREATE INDEX releases_by_project ON releases(project_id, created_at DESC);
CREATE TABLE release_files (
  release_id TEXT NOT NULL REFERENCES releases(id), path TEXT NOT NULL, size INTEGER NOT NULL, sha256 TEXT NOT NULL, content_type TEXT NOT NULL,
  bytes BLOB, PRIMARY KEY (release_id, path)
);
CREATE TABLE publication_txs (
  release_id TEXT NOT NULL REFERENCES releases(id), tx_id TEXT NOT NULL, seq INTEGER NOT NULL, hash TEXT NOT NULL,
  phase TEXT NOT NULL, block_number TEXT, gas_used TEXT, explanation TEXT, submitted_at INTEGER NOT NULL, observed_at INTEGER,
  PRIMARY KEY (release_id, tx_id, hash)
);
CREATE TABLE verification_runs (
  id TEXT PRIMARY KEY, release_id TEXT NOT NULL REFERENCES releases(id), started_at INTEGER NOT NULL, completed_at INTEGER,
  verdict TEXT, reasons_json TEXT, independent INTEGER NOT NULL DEFAULT 1, evidence_json TEXT
);
CREATE INDEX runs_by_release ON verification_runs(release_id, started_at DESC);
CREATE TABLE approval_challenges (
  nonce TEXT PRIMARY KEY, release_id TEXT NOT NULL REFERENCES releases(id), claim_json TEXT NOT NULL, created_at INTEGER NOT NULL, expires_at INTEGER NOT NULL, used INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE approvals (
  id TEXT PRIMARY KEY, release_id TEXT NOT NULL UNIQUE REFERENCES releases(id), approver TEXT NOT NULL, signature TEXT NOT NULL,
  claim_json TEXT NOT NULL, nonce TEXT NOT NULL UNIQUE, policy TEXT NOT NULL, created_at INTEGER NOT NULL
);
CREATE TABLE release_events (
  seq INTEGER PRIMARY KEY AUTOINCREMENT, release_id TEXT NOT NULL REFERENCES releases(id), at INTEGER NOT NULL, type TEXT NOT NULL,
  actor TEXT, from_state TEXT, to_state TEXT, data_json TEXT
);
CREATE INDEX events_by_release ON release_events(release_id, seq);
CREATE TABLE sessions (
  token_hash TEXT PRIMARY KEY, address TEXT NOT NULL, created_at INTEGER NOT NULL, expires_at INTEGER NOT NULL
);
CREATE TABLE auth_nonces (
  nonce TEXT PRIMARY KEY, created_at INTEGER NOT NULL, used INTEGER NOT NULL DEFAULT 0
);
-- append-only protection for the audit trail
CREATE TRIGGER release_events_no_update BEFORE UPDATE ON release_events BEGIN SELECT RAISE(ABORT, 'release_events is append-only'); END;
CREATE TRIGGER release_events_no_delete BEFORE DELETE ON release_events BEGIN SELECT RAISE(ABORT, 'release_events is append-only'); END;
CREATE TRIGGER approvals_no_update BEFORE UPDATE ON approvals BEGIN SELECT RAISE(ABORT, 'approvals are immutable'); END;
CREATE TRIGGER approvals_no_delete BEFORE DELETE ON approvals BEGIN SELECT RAISE(ABORT, 'approvals are immutable'); END;
`,
  },
  {
    id: 2,
    sql: `
CREATE TABLE drill_fixture (
  release_id TEXT PRIMARY KEY REFERENCES releases(id), mode TEXT NOT NULL CHECK (mode IN ('normal','altered','down')), updated_at INTEGER NOT NULL
);
CREATE TABLE drill_runs (
  id TEXT PRIMARY KEY, release_id TEXT NOT NULL REFERENCES releases(id), mode TEXT NOT NULL, started_at INTEGER NOT NULL, completed_at INTEGER,
  origin_json TEXT, recovery_json TEXT, events_json TEXT
);
CREATE INDEX drills_by_release ON drill_runs(release_id, started_at DESC);
`,
  },
  {
    id: 3,
    sql: `ALTER TABLE sessions ADD COLUMN preview INTEGER NOT NULL DEFAULT 0;`,
  },
];

export type Db = DatabaseSync;
declare global {
  var __fallbackDb: Db | undefined;
  var __fallbackDbPath: string | undefined;
}

export function openDb(file: string): Db {
  if (file !== ':memory:') mkdirSync(path.dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;');
  db.exec('CREATE TABLE IF NOT EXISTS schema_migrations (id INTEGER PRIMARY KEY, applied_at INTEGER NOT NULL)');
  const done = new Set((db.prepare('SELECT id FROM schema_migrations').all() as Array<{ id: number }>).map((r) => r.id));
  for (const m of MIGRATIONS) {
    if (done.has(m.id)) continue;
    db.exec('BEGIN');
    try {
      db.exec(m.sql);
      db.prepare('INSERT INTO schema_migrations (id, applied_at) VALUES (?, ?)').run(m.id, Date.now());
      db.exec('COMMIT');
    } catch (e) {
      db.exec('ROLLBACK');
      throw e;
    }
  }
  return db;
}

export function getDb(): Db {
  const file = appConfig().dbPath;
  if (!globalThis.__fallbackDb || globalThis.__fallbackDbPath !== file) {
    const db = openDb(file);
    // Operator rotation: when the configured operator changed since the last run, the old operator's sessions end here,
    // at startup, rather than lingering until they expire (audit 2026-12-01, finding 4).
    const op = appConfig().operatorAddress;
    if (op) db.prepare('DELETE FROM sessions WHERE lower(address) != ?').run(op.toLowerCase());
    else db.prepare('DELETE FROM sessions').run();
    globalThis.__fallbackDb = db;
    globalThis.__fallbackDbPath = file;
  }
  return globalThis.__fallbackDb;
}

/** Runs fn inside BEGIN IMMEDIATE ... COMMIT so concurrent writers serialise and a failure rolls everything back. */
export function tx<T>(db: Db, fn: () => T): T {
  db.exec('BEGIN IMMEDIATE');
  try {
    const r = fn();
    db.exec('COMMIT');
    return r;
  } catch (e) {
    try {
      db.exec('ROLLBACK');
    } catch {
      /* already rolled back */
    }
    throw e;
  }
}

export const nowMs = () => Date.now();
export const row = <T>(v: unknown): T | undefined => (v === undefined || v === null ? undefined : (v as T));
