import { bodyJson, json, mutating, rateLimit } from '@/lib/http';
import { getRelease, setupQuote } from '@/lib/service';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Read-only: owner / opened / activated state of a circuit and the live cost of whatever setup is missing. */
export const POST = mutating<{ params: Promise<{ id: string }> }>(
  async (req, ctx, operator) => {
    rateLimit('check:' + operator, 60);
    const { id } = await ctx.params;
    getRelease(id);
    const { circuit } = await bodyJson<{ circuit?: string }>(req);
    return json(await setupQuote(String(circuit ?? ''), operator));
  },
  { allowPreview: true },
);
