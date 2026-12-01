'use client';
import * as React from 'react';
import { useRouter } from 'next/navigation';
import { Button, Callout, Card, CardBody, CardHeader, LiveRegion } from '@fallback/ui';

export function VerifyPanel({ releaseId, state, hasRun }: { releaseId: string; state: string; hasRun: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [slow, setSlow] = React.useState(false);

  async function run() {
    setBusy(true);
    setError(null);
    setSlow(false);
    const t = setTimeout(() => setSlow(true), 8000);
    try {
      const r = await fetch(`/api/releases/${releaseId}/verify`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' });
      const j = (await r.json()) as { error?: { message: string } };
      if (!r.ok) throw new Error(j.error?.message ?? 'Verification could not start.');
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Verification failed to run.');
    } finally {
      clearTimeout(t);
      setBusy(false);
    }
  }
  const retry = hasRun;
  return (
    <Card aria-labelledby="verify-h">
      <CardHeader
        id="verify-h"
        title="Independently verify"
        description="Fallback re-reads the files from X Layer through at least two independent nodes at one pinned block, recomputes every SHA-256, and compares with the manifest. The upload buffer is never used."
      />
      <CardBody className="space-y-4">
        {state === 'VERIFICATION_INCONCLUSIVE' ? (
          <Callout tone="warning" role="status" title="The last check could not confirm the release">
            The chain could not be read reliably. Nothing is shown as verified. Retry when the nodes are reachable.
          </Callout>
        ) : null}
        <div className="flex flex-wrap items-center gap-3">
          <Button size="lg" onClick={run} loading={busy}>
            {busy ? 'Verifying…' : retry ? 'Run verification again' : 'Run independent verification'}
          </Button>
        </div>
        <LiveRegion className="text-sm text-muted">
          {busy ? (slow ? 'Still reading from the chain. Public nodes can be slow; this can take a minute.' : 'Reading files from the chain through independent nodes…') : ''}
        </LiveRegion>
        {error ? (
          <Callout tone="danger" role="alert" title="Verification could not run">
            {error}
          </Callout>
        ) : null}
      </CardBody>
    </Card>
  );
}
