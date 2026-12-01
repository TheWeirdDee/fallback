import { handle, json } from '@/lib/http';
import { SESSION_COOKIE, sessionFromToken } from '@/lib/auth';
import { appConfig } from '@/lib/config';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const GET = handle(async (req) => {
  const c = appConfig();
  return json({ address: sessionFromToken(req.cookies.get(SESSION_COOKIE)?.value), configured: !!c.operatorAddress, environment: c.chain.environment });
});
