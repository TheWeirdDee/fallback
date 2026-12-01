import { apiError, bodyJson, json, mutating, rateLimit } from '@/lib/http';
import { runDrill, type DrillMode } from '@/lib/drill';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 120;

export const POST = mutating(
  async (req, _ctx, operator) => {
    rateLimit('drill:' + operator, 10);
    const { releaseId, mode } = await bodyJson<{ releaseId?: string; mode?: string }>(req);
    if (!releaseId || !mode) return apiError(400, 'BAD_REQUEST', 'releaseId and mode are required.');
    return json(await runDrill(releaseId, mode as DrillMode, operator));
  },
  { allowPreview: true },
);
