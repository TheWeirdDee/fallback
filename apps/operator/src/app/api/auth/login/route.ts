import { apiError, assertSameOrigin, bodyJson, handle, json, rateLimit } from '@/lib/http';
import { cookieOptions, login, SESSION_COOKIE } from '@/lib/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const POST = handle(async (req) => {
  assertSameOrigin(req);
  rateLimit('login:' + (req.headers.get('x-forwarded-for') ?? 'local'), 15);
  const { nonce, signature } = await bodyJson<{ nonce?: string; signature?: string }>(req);
  if (!nonce || !/^[0-9a-f]{32}$/.test(nonce) || !signature || !/^0x[0-9a-fA-F]{130}$/.test(signature)) return apiError(400, 'BAD_REQUEST', 'nonce and signature are required.');
  const r = await login(nonce, signature as `0x${string}`);
  if (!r.ok) return apiError(r.status, r.code, r.message);
  const res = json({ address: r.address });
  res.cookies.set(SESSION_COOKIE, r.token, cookieOptions(r.expiresAt));
  return res;
});
