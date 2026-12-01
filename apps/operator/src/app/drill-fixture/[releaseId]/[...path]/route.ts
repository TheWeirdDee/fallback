import { NextResponse, type NextRequest } from 'next/server';
import { fixtureBody } from '@/lib/drill';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * TEST FIXTURE ONLY (Controlled Recovery Drill). Stands in for an "ordinary origin" so the drill can observe a real HTTP
 * response. Uploaded content is untrusted, so it is NEVER served with an executable content type from the dashboard origin:
 * octet-stream + nosniff + `sandbox` CSP + attachment. It exists only for releases an operator started a drill on.
 */
export async function GET(_req: NextRequest, ctx: { params: Promise<{ releaseId: string; path: string[] }> }) {
  const { releaseId, path } = await ctx.params;
  const rel = path.map((p) => decodeURIComponent(p)).join('/');
  const body = fixtureBody(releaseId, rel);
  const baseHeaders = { 'x-fallback-drill': 'controlled-test-fixture', 'x-content-type-options': 'nosniff', 'content-security-policy': "default-src 'none'; sandbox", 'cache-control': 'no-store' };
  if (body === 'down') return new NextResponse('Controlled test: the fixture is simulating an outage.', { status: 503, headers: { ...baseHeaders, 'content-type': 'text/plain; charset=utf-8' } });
  if (!body) return new NextResponse('Not found', { status: 404, headers: { ...baseHeaders, 'content-type': 'text/plain; charset=utf-8' } });
  return new NextResponse(Buffer.from(body.bytes), {
    status: 200,
    headers: { ...baseHeaders, 'content-type': 'application/octet-stream', 'content-disposition': 'attachment', 'x-drill-mode': body.mode },
  });
}
