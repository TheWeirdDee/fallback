import { json, mutating, rateLimit } from '@/lib/http';
import { approvalBlockersFor, runVerification } from '@/lib/service';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 120;

/** Independent verification: re-reads the chain (quorum, pinned block), never uses the upload buffer. */
export const POST = mutating<{ params: Promise<{ id: string }> }>(async (_req, ctx, operator) => {
  rateLimit('verify:' + operator, 10);
  const { id } = await ctx.params;
  const evidence = await runVerification(id, operator);
  return json({
    verdict: evidence.verdict,
    reasons: evidence.reasons,
    messages: evidence.messages,
    pinnedBlock: evidence.pinnedBlock,
    finality: evidence.finality,
    approvalBlockers: approvalBlockersFor(id),
  });
});
