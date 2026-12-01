import { authed, json } from '@/lib/http';
import { recoveryUrlFor } from '@/lib/service';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const GET = authed<{ params: Promise<{ id: string }> }>(async (_req, ctx) => json({ url: recoveryUrlFor((await ctx.params).id) }), { allowPreview: true });
