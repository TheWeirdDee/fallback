import { assertSameOrigin, handle, json } from '@/lib/http';
import { cookieOptions, logout, SESSION_COOKIE } from '@/lib/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const POST = handle(async (req) => {
  assertSameOrigin(req);
  logout(req.cookies.get(SESSION_COOKIE)?.value);
  const res = json({ ok: true });
  res.cookies.set(SESSION_COOKIE, '', cookieOptions());
  return res;
});
