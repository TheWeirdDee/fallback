import { apiError, bodyJson, json, mutating } from '@/lib/http';
import { approveRelease } from '@/lib/service';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const POST = mutating<{ params: Promise<{ id: string }> }>(async (req, ctx, operator) => {
  const { id } = await ctx.params;
  const { nonce, signature } = await bodyJson<{ nonce?: string; signature?: string }>(req);
  if (!nonce || !/^[0-9a-f]{32}$/.test(nonce) || !signature || !/^0x[0-9a-fA-F]{130}$/.test(signature)) return apiError(400, 'BAD_REQUEST', 'nonce and signature are required.');
  const r = await approveRelease(id, nonce, signature as `0x${string}`, operator);
  return json({ state: r.release.state, supersededId: r.supersededId, recoveryUrl: r.recoveryUrl });
});
