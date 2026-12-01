import { authed, json } from '@/lib/http';
import { remainingPlan } from '@/lib/service';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Transactions still to be signed, computed from CHAIN state (so publication is resumable). */
export const GET = authed<{ params: Promise<{ id: string }> }>(async (_req, ctx) => json(await remainingPlan((await ctx.params).id)));
