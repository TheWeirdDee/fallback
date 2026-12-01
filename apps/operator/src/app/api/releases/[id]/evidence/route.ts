import { NextResponse } from 'next/server';
import { authed } from '@/lib/http';
import { approvalOf, eventsOf, filesOf, getRelease, runsOf, txsOf } from '@/lib/service';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Downloadable evidence bundle (P1). Observed facts and operator-supplied metadata live under separate keys. No file bytes, no secrets. */
export const GET = authed<{ params: Promise<{ id: string }> }>(
  async (_req, ctx) => {
    const { id } = await ctx.params;
    const r = getRelease(id);
    const bundle = {
      schema: 'fallback.evidence-bundle/1',
      generatedAt: new Date().toISOString(),
      caution: 'A hash match shows the retrieved bytes equal the approved manifest. It does not show the code is free of bugs or malicious logic.',
      environment: r.environment,
      operatorSupplied: { version: r.version, sourceCommit: r.source_commit, circuitName: r.name, manifest: r.manifest_json ? JSON.parse(r.manifest_json) : null },
      identity: {
        chainId: r.chain_id,
        registry: r.registry,
        container: r.container,
        circuits: r.circuits,
        tokenId: r.token_id,
        releaseId: r.release_id,
        releaseDigest: r.release_digest,
        manifestDigest: r.manifest_digest,
      },
      files: filesOf(id),
      transactions: txsOf(id),
      observedVerificationRuns: runsOf(id).map((x) => ({
        id: x.id,
        startedAt: x.started_at,
        completedAt: x.completed_at,
        verdict: x.verdict,
        evidence: x.evidence_json ? JSON.parse(x.evidence_json) : null,
      })),
      approval: approvalOf(id) ?? null,
      events: eventsOf(id),
    };
    return new NextResponse(JSON.stringify(bundle, null, 2), {
      headers: { 'content-type': 'application/json', 'content-disposition': `attachment; filename="fallback-evidence-${r.release_id ?? r.id}.json"` },
    });
  },
  { allowPreview: true },
);
