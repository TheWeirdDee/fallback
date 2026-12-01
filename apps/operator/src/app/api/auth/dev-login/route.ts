import { apiError, assertSameOrigin, handle, json } from '@/lib/http';
import { cookieOptions, devLogin, SESSION_COOKIE } from '@/lib/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Local preview sign-in. Returns 404 unless NODE_ENV=development, FALLBACK_DEV_LOGIN=1 and the fork test environment are all set. */
export const POST = handle(async (req) => {
  assertSameOrigin(req);
  const r = devLogin();
  if (!r.ok) return apiError(r.status, r.code, r.message);
  const res = json({ address: r.address, preview: true });
  res.cookies.set(SESSION_COOKIE, r.token, cookieOptions(r.expiresAt));
  return res;
});
