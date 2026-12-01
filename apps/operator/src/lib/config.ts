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

export function appConfig(): AppConfig {
  if (cached) return cached;
  const env = process.env;
  const op = env.FALLBACK_OPERATOR_ADDRESS?.trim();
  if (op && !isAddress(op, { strict: false })) throw new Error('FALLBACK_OPERATOR_ADDRESS is not a valid address');
  const chain = chainConfigFromEnv(env);
  const recoveryOrigin = (env.FALLBACK_RECOVERY_ORIGIN ?? 'http://localhost:3100').replace(/\/+$/, '');
  const operatorOrigin = (env.FALLBACK_OPERATOR_ORIGIN ?? 'http://localhost:3000').replace(/\/+$/, '');
  // The recovery viewer must be a different origin from the dashboard (PRD 5.6). Fail at startup, not silently.
  if (new URL(recoveryOrigin).origin === new URL(operatorOrigin).origin) throw new Error('FALLBACK_RECOVERY_ORIGIN must differ from FALLBACK_OPERATOR_ORIGIN');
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
