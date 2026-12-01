import { json, mutating, rateLimit } from '@/lib/http';
import { createApprovalChallenge } from '@/lib/service';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Returns the exact text the operator's wallet must sign. Refused unless every approval guard already passes. */
export const POST = mutating<{ params: Promise<{ id: string }> }>(async (_req, ctx, operator) => {
  rateLimit('chal:' + operator, 20);
  return json(createApprovalChallenge((await ctx.params).id, operator));
});
