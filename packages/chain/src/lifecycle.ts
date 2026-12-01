// Transaction lifecycle (PRD 5.3): pending -> included -> confirmed, or reverted / unknown / reorged.
// A submitted hash is never "published". The classifier is pure so every path is unit-testable.
export type TxPhase = 'submitted' | 'pending' | 'included' | 'confirmed' | 'reverted' | 'reorged' | 'unknown';

export interface TxObservation {
  /** the node knows the transaction (mempool or mined) */
  known: boolean;
  receipt: { status: 'success' | 'reverted'; blockNumber: bigint; blockHash: string } | null;
  headBlock: bigint | null;
  /** hash of the canonical block at receipt.blockNumber right now (for reorg detection) */
  canonicalHashAtReceiptBlock: string | null;
  rpcError?: string;
}
export interface FinalityPolicy {
  minConfirmations: number;
}
// Both exceed the verifier's read pin (head - 2), so a confirmed publication is always visible to the independent read.
export const DEFAULT_POLICY: Record<'mainnet' | 'fork', FinalityPolicy> = { mainnet: { minConfirmations: 5 }, fork: { minConfirmations: 3 } };

export interface TxStatus {
  phase: TxPhase;
  confirmations: number;
  explanation: string;
  blockNumber?: bigint;
}

export function classifyTransaction(o: TxObservation, policy: FinalityPolicy): TxStatus {
  if (o.rpcError) return { phase: 'unknown', confirmations: 0, explanation: `Could not read the transaction status: ${o.rpcError}. It may still be pending or mined; check again.` };
  if (!o.receipt) {
    return o.known
      ? { phase: 'pending', confirmations: 0, explanation: 'The network has the transaction but it is not in a block yet. It is not published.' }
      : { phase: 'unknown', confirmations: 0, explanation: 'The node does not know this transaction. It may have been dropped or not yet propagated. It is not published.' };
  }
  if (o.canonicalHashAtReceiptBlock !== null && o.canonicalHashAtReceiptBlock.toLowerCase() !== o.receipt.blockHash.toLowerCase()) {
    return {
      phase: 'reorged',
      confirmations: 0,
      blockNumber: o.receipt.blockNumber,
      explanation: 'The block containing this transaction was replaced (chain reorganisation). Resubmit or check again.',
    };
  }
  if (o.receipt.status === 'reverted')
    return { phase: 'reverted', confirmations: 0, blockNumber: o.receipt.blockNumber, explanation: 'The transaction was mined but failed (reverted). Nothing was written by it.' };
  const conf = o.headBlock === null ? 1 : Number(o.headBlock - o.receipt.blockNumber) + 1;
  if (conf >= policy.minConfirmations) return { phase: 'confirmed', confirmations: conf, blockNumber: o.receipt.blockNumber, explanation: `Mined with ${conf} confirmations.` };
  return { phase: 'included', confirmations: conf, blockNumber: o.receipt.blockNumber, explanation: `Mined, waiting for ${policy.minConfirmations} confirmations (${conf} so far).` };
}

/** Publication-level phase from the per-transaction phases. */
export function aggregatePublication(phases: TxPhase[], total: number): { phase: 'not_started' | 'pending' | 'confirmed' | 'failed' | 'unknown'; detail: string } {
  if (phases.length === 0) return { phase: 'not_started', detail: 'No transaction submitted yet.' };
  if (phases.some((p) => p === 'reverted' || p === 'reorged')) return { phase: 'failed', detail: 'At least one transaction failed or was reorganised away.' };
  if (phases.some((p) => p === 'unknown')) return { phase: 'unknown', detail: 'The status of at least one transaction is unknown.' };
  if (phases.length === total && phases.every((p) => p === 'confirmed')) return { phase: 'confirmed', detail: 'All transactions are confirmed. Independent verification is still required.' };
  return { phase: 'pending', detail: `${phases.filter((p) => p === 'confirmed').length} of ${total} transactions confirmed.` };
}
