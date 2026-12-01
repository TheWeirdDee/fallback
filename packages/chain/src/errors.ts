// Maps kernel / transport errors to Fallback's precise reasons. Anything we cannot classify becomes UNKNOWN and
// the verdict is INCONCLUSIVE: an unexplained failure is never a success.
import type { Reason } from '@fallback/core';

export interface Classified {
  result: 'UNREACHABLE' | 'INCONCLUSIVE';
  reason: Reason;
  message: string;
}

type KErr = { code?: string; name?: string; messages?: { en?: string }; message?: string; detail?: unknown };

export function classifyReadError(err: unknown): Classified {
  const e = (err ?? {}) as KErr;
  const en = e.messages?.en ?? e.message ?? String(err);
  if (e.code === 'rpc') {
    if (/different results/i.test(en)) return { result: 'INCONCLUSIVE', reason: 'RPC_DISAGREEMENT', message: en };
    if (/behind the others/i.test(en)) return { result: 'INCONCLUSIVE', reason: 'STALE_PIN', message: en };
    if (/must agree|only \d+ responded|No RPC nodes/i.test(en)) return { result: 'UNREACHABLE', reason: 'RPC_UNAVAILABLE', message: en };
  }
  if (e.code === 'chain') return { result: 'INCONCLUSIVE', reason: 'RPC_UNAVAILABLE', message: en };
  if (/fetch failed|ECONN|ENOTFOUND|timeout|aborted/i.test(en)) return { result: 'UNREACHABLE', reason: 'RPC_UNAVAILABLE', message: en };
  return { result: 'INCONCLUSIVE', reason: 'UNKNOWN', message: en };
}
