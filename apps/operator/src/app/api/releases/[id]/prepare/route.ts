import { bodyJson, json, mutating, rateLimit } from '@/lib/http';
import { prepareRelease } from '@/lib/service';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Chooses the container (circuit) for a validated release and builds the publication plan. No transaction is sent. */
export const POST = mutating<{ params: Promise<{ id: string }> }>(async (req, ctx, operator) => {
  rateLimit('prepare:' + operator, 30);
  const { id } = await ctx.params;
  const { circuit } = await bodyJson<{ circuit?: string }>(req);
  return json(await prepareRelease(id, String(circuit ?? ''), operator, operator));
});
