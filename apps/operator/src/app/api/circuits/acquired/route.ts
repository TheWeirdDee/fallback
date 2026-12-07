import { bodyJson, json, mutating, rateLimit } from '@/lib/http';
import { circuitFromTapeout } from '@/lib/service';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Read-only: resolve the circuit name created by a confirmed tape-out, re-read from the chain (never trusted from the client). */
export const POST = mutating(
  async (req, _ctx, operator) => {
    rateLimit('circuit-acquired:' + operator, 30);
    const { hash, cpuNumber } = await bodyJson<{ hash?: string; cpuNumber?: string }>(req);
    return json(await circuitFromTapeout(String(hash ?? ''), String(cpuNumber ?? ''), operator));
  },
  { allowPreview: true },
);
