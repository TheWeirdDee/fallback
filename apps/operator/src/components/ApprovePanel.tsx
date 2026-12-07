'use client';
import * as React from 'react';
import { useRouter } from 'next/navigation';
import { Button, Callout, Card, CardBody, CardHeader, ConfirmDialog, LiveRegion } from '@fallback/ui';
import { connect, personalSign, WalletError } from '@/lib/wallet';

export function ApprovePanel({
  releaseId,
  version,
  name,
  enabled,
  blockers,
  operator,
  rejected,
}: {
  releaseId: string;
  version: string;
  name: string;
  enabled: boolean;
  blockers: string[];
  operator: string;
  rejected: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = React.useState(false);
  const [reverifying, setReverifying] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [msg, setMsg] = React.useState('');

  async function reverify() {
    setReverifying(true);
    setError(null);
    try {
      const r = await fetch(`/api/releases/${releaseId}/verify`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' });
      const j = (await r.json()) as { error?: { message: string } };
      if (!r.ok) throw new Error(j.error?.message ?? 'Verification could not start.');
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Verification failed to run.');
    } finally {
      setReverifying(false);
    }
  }

  async function approve() {
    setBusy(true);
    setError(null);
    try {
      const { address } = await connect();
      if (address.toLowerCase() !== operator.toLowerCase()) throw new WalletError('FAILED', 'Switch your wallet to the signed-in operator account.');
      setMsg('Preparing the approval text…');
      const ch = await fetch(`/api/releases/${releaseId}/approval/challenge`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' });
      const c = (await ch.json()) as { nonce?: string; message?: string; error?: { message: string } };
      if (!ch.ok || !c.nonce || !c.message) throw new Error(c.error?.message ?? 'Approval is not available.');
      setMsg('Confirm the signature in your wallet. Review the text it shows.');
      const signature = await personalSign(c.message, address);
      setMsg('Recording the approval…');
      const r = await fetch(`/api/releases/${releaseId}/approval/approve`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ nonce: c.nonce, signature }) });
      const j = (await r.json()) as { error?: { message: string } };
      if (!r.ok) throw new Error(j.error?.message ?? 'The approval was not accepted.');
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Approval failed.');
    } finally {
      setBusy(false);
      setMsg('');
    }
  }

  return (
    <Card aria-labelledby="approve-h">
      <CardHeader
        id="approve-h"
        title="Approve this release"
        description="Approval is a separate, deliberate act. It is signed by the operator wallet and bound to this exact manifest digest, chain, registry and container."
      />
      <CardBody className="space-y-4">
        {rejected ? (
          <Callout tone="warning" title="You previously declined to approve">
            Re-verify the release before approving it.
          </Callout>
        ) : null}
        {!enabled ? (
          <Callout tone="warning" role="status" title="Approval is not available yet">
            <ul className="list-disc space-y-1 pl-5">
              {blockers.map((b, i) => (
                <li key={i}>{b}</li>
              ))}
            </ul>
            <div className="mt-4">
              <Button variant="secondary" onClick={reverify} loading={reverifying} disabled={busy}>
                Re-verify now
              </Button>
            </div>
          </Callout>
        ) : (
          <Callout tone="success" role="status" title="Verification succeeded: this release can be approved">
            Files read from the chain match the manifest. Approving does not mean the code is free of bugs or malicious logic.
          </Callout>
        )}
        <ConfirmDialog
          title={`Approve version ${version}?`}
          confirmLabel="Sign and approve"
          onConfirm={approve}
          description={
            <>
              <p>
                You will sign a message in your wallet that binds your approval to <span className="mono">{name}</span> and this release’s manifest digest.
              </p>
              <p className="mt-2">Approving makes this the current recovery release and marks any previous one as superseded. History is kept.</p>
            </>
          }
          trigger={
            <Button size="lg" disabled={!enabled} loading={busy} aria-describedby={!enabled ? 'approve-blockers' : undefined}>
              Approve release…
            </Button>
          }
        />
        {!enabled ? (
          <p id="approve-blockers" className="sr-only">
            Approval is disabled until independent verification succeeds.
          </p>
        ) : null}
        <LiveRegion className="text-sm text-muted">{msg}</LiveRegion>
        {error ? (
          <Callout tone="danger" role="alert" title="Not approved">
            {error}
          </Callout>
        ) : null}
      </CardBody>
    </Card>
  );
}
