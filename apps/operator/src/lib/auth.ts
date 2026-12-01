// Operator authentication: sign a server-issued nonce with the configured operator wallet (no password, no key custody).
// Visitors never authenticate. Session = random 256-bit token in an httpOnly, SameSite=Strict cookie; only its SHA-256
// is stored. The recovery origin is a different origin and never receives this cookie.
import { createHash, randomBytes } from 'node:crypto';
import { getAddress, recoverMessageAddress } from 'viem';
import { appConfig } from './config.ts';
import { getDb, nowMs } from './db.ts';

export const SESSION_COOKIE = 'fb_session';
const NONCE_TTL_MS = 5 * 60 * 1000;
const SESSION_TTL_MS = 8 * 60 * 60 * 1000;

const sha = (s: string) => createHash('sha256').update(s).digest('hex');

export function loginMessage(nonce: string, issuedAtMs: number): string {
  return [
    'Fallback operator sign-in',
    `Origin: ${appConfig().operatorOrigin}`,
    `Nonce: ${nonce}`,
    `Issued at: ${new Date(issuedAtMs).toISOString()}`,
    '',
    'Signing in does not send a transaction, spend funds, or approve a release.',
  ].join('\n');
}

export function issueNonce(): { nonce: string; message: string } {
  const nonce = randomBytes(16).toString('hex');
  const t = nowMs();
  getDb().prepare('INSERT INTO auth_nonces (nonce, created_at) VALUES (?, ?)').run(nonce, t);
  getDb()
    .prepare('DELETE FROM auth_nonces WHERE created_at < ?')
    .run(t - 60 * 60 * 1000);
  return { nonce, message: loginMessage(nonce, t) };
}

export type LoginResult = { ok: true; token: string; address: `0x${string}`; expiresAt: number } | { ok: false; status: number; code: string; message: string };

export async function login(nonce: string, signature: `0x${string}`): Promise<LoginResult> {
  const app = appConfig();
  if (!app.operatorAddress) return { ok: false, status: 503, code: 'NOT_CONFIGURED', message: 'The operator wallet is not configured. Set FALLBACK_OPERATOR_ADDRESS and restart.' };
  const d = getDb();
  const row = d.prepare('SELECT nonce, created_at, used FROM auth_nonces WHERE nonce = ?').get(nonce) as { nonce: string; created_at: number; used: number } | undefined;
  if (!row || row.used) return { ok: false, status: 401, code: 'BAD_NONCE', message: 'That sign-in request is unknown or already used.' };
  if (nowMs() - row.created_at > NONCE_TTL_MS) return { ok: false, status: 401, code: 'EXPIRED', message: 'That sign-in request expired. Try again.' };
  let signer: `0x${string}`;
  try {
    signer = getAddress(await recoverMessageAddress({ message: loginMessage(nonce, row.created_at), signature }));
  } catch {
    return { ok: false, status: 401, code: 'BAD_SIGNATURE', message: 'The signature could not be verified.' };
  }
  const consumed = d.prepare('UPDATE auth_nonces SET used = 1 WHERE nonce = ? AND used = 0').run(nonce);
  if (consumed.changes !== 1) return { ok: false, status: 401, code: 'BAD_NONCE', message: 'That sign-in request is unknown or already used.' };
  if (signer !== app.operatorAddress) return { ok: false, status: 403, code: 'NOT_OPERATOR', message: 'This wallet is not the configured operator for this Fallback instance.' };
  const token = randomBytes(32).toString('base64url');
  const expiresAt = nowMs() + SESSION_TTL_MS;
  d.prepare('INSERT INTO sessions (token_hash, address, created_at, expires_at, preview) VALUES (?,?,?,?,0)').run(sha(token), signer, nowMs(), expiresAt);
  return { ok: true, token, address: signer, expiresAt };
}

/**
 * A session is valid only while it is unexpired AND belongs to the operator configured right now. After the operator address
 * is changed (rotation), sessions of the previous operator are deleted on first use instead of staying valid until expiry
 * (audit 2026-12-01, finding 4). Startup also purges them: see purgeForeignSessions().
 */
function liveSession(token: string | undefined | null): { address: `0x${string}`; preview: boolean } | null {
  if (!token) return null;
  const d = getDb();
  const row = d.prepare('SELECT address, expires_at, preview FROM sessions WHERE token_hash = ?').get(sha(token)) as { address: string; expires_at: number; preview: number } | undefined;
  if (!row) return null;
  const operator = appConfig().operatorAddress;
  if (row.expires_at < nowMs() || !operator || row.address.toLowerCase() !== operator.toLowerCase()) {
    d.prepare('DELETE FROM sessions WHERE token_hash = ?').run(sha(token));
    return null;
  }
  return { address: row.address as `0x${string}`, preview: row.preview === 1 };
}

export function sessionFromToken(token: string | undefined | null): `0x${string}` | null {
  return liveSession(token)?.address ?? null;
}

/** Deletes every session that does not belong to the configured operator. Safe to call repeatedly. */
export function purgeForeignSessions(): number {
  const operator = appConfig().operatorAddress;
  const r = operator ? getDb().prepare('DELETE FROM sessions WHERE lower(address) != ?').run(operator.toLowerCase()) : getDb().prepare('DELETE FROM sessions').run();
  return Number(r.changes);
}
export interface SessionInfo {
  address: `0x${string}`;
  preview: boolean;
}
/** Like sessionFromToken, but also says whether this is a developer-preview session (look only: no publish, verify or approve). */
export function sessionInfoFromToken(token: string | undefined | null): SessionInfo | null {
  return liveSession(token);
}
export function logout(token: string | undefined | null) {
  if (token) getDb().prepare('DELETE FROM sessions WHERE token_hash = ?').run(sha(token));
}

export function cookieOptions(expiresAt?: number) {
  const secure = new URL(appConfig().operatorOrigin).protocol === 'https:';
  return { httpOnly: true, sameSite: 'strict' as const, secure, path: '/', ...(expiresAt ? { expires: new Date(expiresAt) } : { maxAge: 0 }) };
}

/**
 * LOCAL PREVIEW ONLY. Lets a developer look at the operator pages without a wallet extension. It is impossible to enable in a
 * production build, against mainnet, or without the explicit FALLBACK_DEV_LOGIN=1 opt-in. It cannot sign anything: publishing and
 * approval still need a real wallet signature.
 */
export function devLoginEnabled(): boolean {
  return process.env.NODE_ENV === 'development' && process.env.FALLBACK_DEV_LOGIN === '1' && appConfig().chain.environment === 'fork';
}
export function devLogin(): LoginResult {
  const app = appConfig();
  if (!devLoginEnabled()) return { ok: false, status: 404, code: 'NOT_AVAILABLE', message: 'Preview sign-in is not enabled.' };
  if (!app.operatorAddress) return { ok: false, status: 503, code: 'NOT_CONFIGURED', message: 'The operator wallet is not configured.' };
  const token = randomBytes(32).toString('base64url');
  const expiresAt = nowMs() + SESSION_TTL_MS;
  getDb().prepare('INSERT INTO sessions (token_hash, address, created_at, expires_at, preview) VALUES (?,?,?,?,1)').run(sha(token), app.operatorAddress, nowMs(), expiresAt);
  return { ok: true, token, address: app.operatorAddress, expiresAt };
}
