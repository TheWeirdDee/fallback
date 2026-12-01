import path from 'node:path';
import { getAddress, isAddress } from 'viem';
import { chainConfigFromEnv, type ChainConfig } from '@fallback/chain';

export interface AppConfig {
  chain: ChainConfig;
  operatorAddress: `0x${string}` | null;
  recoveryOrigin: string;
  operatorOrigin: string;
  dbPath: string;
  publisherName: string;
}

let cached: AppConfig | null = null;

/**
 * The recovery portal must not be able to receive the dashboard's session cookie (PRD 5.6). Cookies are scoped by hostname, not
 * port, so a different port is NOT enough: the hostnames must differ. Fails at startup, not silently (audit 2026-12-01,
 * finding 3). A recovery host BELOW the operator host (recover.example.com under example.com) is fine because the session
 * cookie is host-only (no Domain attribute, see cookieOptions in auth.ts), and host-only cookies are never sent to subdomains.
 */
export function assertSeparateOrigins(operatorOrigin: string, recoveryOrigin: string): void {
  const op = new URL(operatorOrigin).hostname.toLowerCase();
  const rec = new URL(recoveryOrigin).hostname.toLowerCase();
  if (op === rec)
    throw new Error(`FALLBACK_RECOVERY_ORIGIN must use a different hostname from FALLBACK_OPERATOR_ORIGIN (both are "${op}"). Different ports are not enough: browsers share cookies across ports.`);
}

export function appConfig(): AppConfig {
  if (cached) return cached;
  const env = process.env;
  const op = env.FALLBACK_OPERATOR_ADDRESS?.trim();
  if (op && !isAddress(op, { strict: false })) throw new Error('FALLBACK_OPERATOR_ADDRESS is not a valid address');
  const chain = chainConfigFromEnv(env);
  // Local defaults use two different HOSTNAMES (localhost vs 127.0.0.1), not just two ports.
  const recoveryOrigin = (env.FALLBACK_RECOVERY_ORIGIN ?? 'http://127.0.0.1:3100').replace(/\/+$/, '');
  const operatorOrigin = (env.FALLBACK_OPERATOR_ORIGIN ?? 'http://localhost:3000').replace(/\/+$/, '');
  assertSeparateOrigins(operatorOrigin, recoveryOrigin);
  cached = {
    chain,
    operatorAddress: op ? getAddress(op) : null,
    recoveryOrigin,
    operatorOrigin,
    dbPath: env.FALLBACK_DB_PATH ? path.resolve(env.FALLBACK_DB_PATH) : path.resolve(process.cwd(), '.data', 'fallback.db'),
    publisherName: env.FALLBACK_PUBLISHER_NAME?.trim() || 'Publisher',
  };
  return cached;
}

/** Test hook: lets integration tests rebuild config after changing process.env. */
export function resetConfigForTests() {
  cached = null;
}
