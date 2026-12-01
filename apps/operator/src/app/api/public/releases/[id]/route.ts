import { LIMITATIONS } from '@fallback/core';
import { apiError, handle, json } from '@/lib/http';
import { getDb } from '@/lib/db';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Public release metadata (PRD 7.4). Read-only, no operator data. Recovery does NOT depend on this endpoint. */
export const GET = handle<{ params: Promise<{ id: string }> }>(async (_req, ctx) => {
  const { id } = await ctx.params;
  const r = getDb()
    .prepare(
      "SELECT release_id, version, state, environment, chain_id, registry, container, circuits, token_id, name, manifest_digest, approved_at FROM releases WHERE release_id = ? AND state IN ('APPROVED_CURRENT','SUPERSEDED')",
    )
    .get(id) as Record<string, unknown> | undefined;
  if (!r) return apiError(404, 'NOT_FOUND', 'No approved release with that id.');
  return json({ ...r, superseded: r.state === 'SUPERSEDED', limitations: LIMITATIONS });
});
