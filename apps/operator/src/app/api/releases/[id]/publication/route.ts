import { authed, json, rateLimit } from '@/lib/http';
import { observePublication } from '@/lib/service';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Observes the real chain for every recorded transaction; advances the release only on confirmed chain state. */
export const GET = authed<{ params: Promise<{ id: string }> }>(async (_req, ctx, operator) => {
  rateLimit('pub:' + operator, 240);
  return json(await observePublication((await ctx.params).id, operator));
});
