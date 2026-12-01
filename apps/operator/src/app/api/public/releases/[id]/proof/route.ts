import { LIMITATIONS } from '@fallback/core';
import { apiError, handle, json } from '@/lib/http';
import { getDb } from '@/lib/db';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Latest independent verification evidence for a public release. Time-bound: a past match is not a guarantee. */
export const GET = handle<{ params: Promise<{ id: string }> }>(async (_req, ctx) => {
  const { id } = await ctx.params;
  const d = getDb();
  const r = d.prepare("SELECT id FROM releases WHERE release_id = ? AND state IN ('APPROVED_CURRENT','SUPERSEDED')").get(id) as { id: string } | undefined;
  if (!r) return apiError(404, 'NOT_FOUND', 'No approved release with that id.');
  const run = d.prepare('SELECT completed_at, verdict, evidence_json FROM verification_runs WHERE release_id = ? AND completed_at IS NOT NULL ORDER BY completed_at DESC LIMIT 1').get(r.id) as
    { completed_at: number; verdict: string; evidence_json: string } | undefined;
  return json({
    checkedAt: run ? new Date(run.completed_at).toISOString() : null,
    verdict: run?.verdict ?? null,
    evidence: run ? JSON.parse(run.evidence_json) : null,
    limitations: LIMITATIONS,
    note: 'This is the operator’s own record. Visitors’ recovery pages verify directly against the chain and do not depend on it.',
  });
});
