import { handle, json, rateLimit } from '@/lib/http';
import { issueNonce } from '@/lib/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const POST = handle(async (req) => {
  rateLimit('nonce:' + (req.headers.get('x-forwarded-for') ?? 'local'), 30);
  return json(issueNonce());
});
