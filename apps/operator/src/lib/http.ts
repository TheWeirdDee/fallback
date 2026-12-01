import { NextResponse, type NextRequest } from 'next/server';
import { appConfig } from './config.ts';
import { ServiceError } from './service.ts';
import { sessionInfoFromToken, SESSION_COOKIE } from './auth.ts';

export const json = (data: unknown, init?: number | ResponseInit) => NextResponse.json(data, typeof init === 'number' ? { status: init } : init);
export const apiError = (status: number, code: string, message: string) => NextResponse.json({ error: { code, message } }, { status });

/** CSRF defence in depth on top of SameSite=Strict: state-changing requests must come from the operator origin. */
export function assertSameOrigin(req: NextRequest): void {
  const origin = req.headers.get('origin');
  const expected = appConfig().operatorOrigin;
  if (!origin || new URL(origin).origin !== new URL(expected).origin) throw new ServiceError(403, 'BAD_ORIGIN', 'Request origin is not the operator dashboard.');
}

export interface AuthOptions {
  /** Developer-preview sessions may call this endpoint (look-only actions). Default: refused. */
  allowPreview?: boolean;
}

export function requireOperator(req: NextRequest, opts: AuthOptions = {}): `0x${string}` {
  const info = sessionInfoFromToken(req.cookies.get(SESSION_COOKIE)?.value);
  if (!info) throw new ServiceError(401, 'UNAUTHENTICATED', 'Sign in with the operator wallet first.');
  // A preview session is not a wallet sign-in. It can look at pages and validate a build; it can never publish, verify or approve.
  if (info.preview && !opts.allowPreview)
    throw new ServiceError(403, 'PREVIEW_SESSION', 'This is a developer preview session, not a wallet sign-in. Publishing, verifying and approving are disabled. Sign in with the operator wallet.');
  return info.address;
}

// tiny fixed-window limiter per (key, bucket); resets on restart. Protects costly endpoints (upload, verify, publish).
const hits = new Map<string, { n: number; reset: number }>();
export function rateLimit(key: string, limit: number, windowMs = 60_000): void {
  const now = Date.now();
  const h = hits.get(key);
  if (!h || h.reset < now) {
    hits.set(key, { n: 1, reset: now + windowMs });
    return;
  }
  if (++h.n > limit) throw new ServiceError(429, 'RATE_LIMITED', 'Too many requests. Wait a moment and try again.');
}

type Handler<C> = (req: NextRequest, ctx: C) => Promise<NextResponse> | NextResponse;
/** Maps ServiceError to JSON; anything else becomes an opaque 500 (details go to the server log, never to the client). */
export function handle<C = unknown>(fn: Handler<C>): Handler<C> {
  return async (req, ctx) => {
    try {
      return await fn(req, ctx);
    } catch (e) {
      if (e instanceof ServiceError) return apiError(e.status, e.code, e.message);
      console.error('[api] unexpected error', req.method, req.nextUrl.pathname, e instanceof Error ? e.message : e);
      return apiError(500, 'INTERNAL', 'Something went wrong on the server. Nothing was changed unless a success message was shown.');
    }
  };
}

export function mutating<C = unknown>(fn: (req: NextRequest, ctx: C, operator: `0x${string}`) => Promise<NextResponse> | NextResponse, opts: AuthOptions = {}): Handler<C> {
  return handle<C>(async (req, ctx) => {
    assertSameOrigin(req);
    const op = requireOperator(req, opts);
    return fn(req, ctx, op);
  });
}
export function authed<C = unknown>(fn: (req: NextRequest, ctx: C, operator: `0x${string}`) => Promise<NextResponse> | NextResponse, opts: AuthOptions = {}): Handler<C> {
  return handle<C>(async (req, ctx) => {
    const op = requireOperator(req, opts);
    return fn(req, ctx, op);
  });
}

/**
 * Reads a request body with a hard byte limit enforced WHILE streaming: a declared Content-Length is only an early hint, and a
 * missing or false one cannot get a larger body buffered (audit 2026-12-01, finding 5). Stops reading and throws 413 as soon as
 * the limit is passed.
 */
export async function readBodyLimited(req: Request, max: number): Promise<Uint8Array> {
  const declared = Number(req.headers.get('content-length') ?? NaN);
  if (Number.isFinite(declared) && declared > max) throw new ServiceError(413, 'TOO_LARGE', 'Request body is too large.');
  if (!req.body) return new Uint8Array(0);
  const reader = req.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > max) {
      await reader.cancel().catch(() => {});
      throw new ServiceError(413, 'TOO_LARGE', 'Request body is too large.');
    }
    chunks.push(value);
  }
  const out = new Uint8Array(total);
  let o = 0;
  for (const c of chunks) {
    out.set(c, o);
    o += c.byteLength;
  }
  return out;
}

export async function bodyJson<T>(req: NextRequest, max = 64 * 1024): Promise<T> {
  const bytes = await readBodyLimited(req, max);
  try {
    return JSON.parse(new TextDecoder().decode(bytes)) as T;
  } catch {
    throw new ServiceError(400, 'BAD_JSON', 'Request body must be valid JSON.');
  }
}
