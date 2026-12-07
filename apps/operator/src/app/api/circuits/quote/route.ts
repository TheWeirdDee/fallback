import { json, mutating, rateLimit } from '@/lib/http';
import { circuitAcquisitionQuote } from '@/lib/service';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Read-only: which existing processor can mint, and the live cost of minting + taping out a circuit there. */
export const POST = mutating(
  async (_req, _ctx, operator) => {
    rateLimit('circuit-quote:' + operator, 30);
    return json(await circuitAcquisitionQuote());
  },
  { allowPreview: true },
);
