import { bodyJson, json, mutating } from '@/lib/http';
import { recordTransaction } from '@/lib/service';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** The browser reports each wallet-submitted transaction hash. A hash is a submission only, never "published". */
export const POST = mutating<{ params: Promise<{ id: string }> }>(async (req, ctx, operator) => {
  const { id } = await ctx.params;
  const { txId, hash } = await bodyJson<{ txId?: string; hash?: string }>(req);
  recordTransaction(id, String(txId ?? ''), String(hash ?? ''), operator);
  return json({ ok: true }, 201);
});
