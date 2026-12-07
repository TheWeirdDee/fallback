'use client';
import * as React from 'react';
import { useRouter } from 'next/navigation';
import { CheckCircle2, CircleDashed, Loader2, XCircle } from 'lucide-react';
import { Button, Callout, Card, CardBody, CardHeader, ConfirmDialog, Field, Input, KeyValue, LiveRegion, StatusBadge } from '@fallback/ui';
import { connect, sendTx, waitForReceipt, WalletError } from '@/lib/wallet';

interface CheckResult {
  ready: boolean;
  reason?: string;
  state?: { name: string; container: string; circuits: string; owner: string; opened: boolean; activated: boolean };
  setup?: { steps: Array<{ id: string; label: string; to: string; data: string; valueWei: string; valueOKB: string; why: string }>; totalValueOKB: string; note: string };
  overwrites?: string[];
  replaces?: string[];
  plan?: { txCount: number; payloadBytes: number; estGas: number; gasModel: string };
  gasPriceWei?: string | null;
}
interface RemainingTx {
  id: string;
  label: string;
  to: string;
  data: string;
  value: string;
  estGas: number;
}
type Row = { id: string; label: string; status: 'waiting' | 'wallet' | 'mining' | 'done' | 'failed'; hash?: string; error?: string };
interface AcquireQuote {
  cpuNumber: string;
  steps: Array<{ id: string; label: string; to: string; data: string; valueWei: string; valueOKB: string; why: string }>;
  totalValueOKB: string;
  note: string;
}

const okb = (wei: bigint) => {
  const s = wei.toString().padStart(19, '0');
  const int = s.slice(0, -18);
  const frac = s.slice(-18).replace(/0+$/, '');
  return `${int}${frac ? '.' + frac : ''}`;
};
async function post<T>(url: string, body: unknown): Promise<T> {
  const r = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  const j = (await r.json()) as T & { error?: { message: string } };
  if (!r.ok) throw new Error((j as { error?: { message: string } }).error?.message ?? 'Request failed.');
  return j;
}

export function PublishPanel({
  releaseId,
  state,
  defaultCircuit,
  operator,
  environment,
}: {
  releaseId: string;
  state: string;
  defaultCircuit: string | null;
  operator: string;
  environment: 'mainnet' | 'fork';
}) {
  const router = useRouter();
  const [circuit, setCircuit] = React.useState(defaultCircuit ?? '');
  const [check, setCheck] = React.useState<CheckResult | null>(null);
  const [rows, setRows] = React.useState<Row[]>([]);
  const [busy, setBusy] = React.useState<null | 'check' | 'setup' | 'prepare' | 'publish' | 'confirm' | 'quote' | 'acquire'>(null);
  const [acq, setAcq] = React.useState<AcquireQuote | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [message, setMessage] = React.useState('');
  const [confirmOpen, setConfirmOpen] = React.useState(false);
  const cancel = React.useRef<AbortController | null>(null);
  const publishing = state === 'AWAITING_PUBLICATION' || state === 'PUBLISHING' || state === 'PUBLICATION_FAILED';

  const fail = (e: unknown) => {
    setError(e instanceof Error ? e.message : 'Something went wrong.');
    setBusy(null);
  };

  async function doCheck() {
    setError(null);
    setBusy('check');
    setMessage('Reading the circuit from X Layer…');
    try {
      const r = await post<CheckResult>(`/api/releases/${releaseId}/check-circuit`, { circuit: circuit.trim() });
      setCheck(r);
      setMessage(r.ready ? 'Circuit is ready.' : 'Circuit needs setup or a different wallet.');
      setBusy(null);
    } catch (e) {
      fail(e);
    }
  }

  async function runSetup() {
    if (!check?.setup) return;
    setError(null);
    setBusy('setup');
    try {
      const { address } = await connect();
      if (address.toLowerCase() !== operator.toLowerCase()) throw new WalletError('FAILED', 'Switch your wallet to the signed-in operator account.');
      for (const step of check.setup.steps) {
        setMessage(`Confirm in your wallet: ${step.label} (${step.valueOKB} OKB)`);
        const hash = await sendTx({ from: address, to: step.to, data: step.data, value: step.valueWei });
        setMessage(`Waiting for ${step.label} to be mined…`);
        const r = await waitForReceipt(hash);
        if (r !== 'success') throw new Error(`${step.label} did not succeed (${r}). Check your wallet and the chain, then try again.`);
      }
      await doCheck();
    } catch (e) {
      fail(e);
    }
  }

  async function quoteCircuit() {
    setError(null);
    setBusy('quote');
    setMessage('Finding a TapeOut processor with capacity and reading live fees…');
    try {
      setAcq(await post<AcquireQuote>('/api/circuits/quote', {}));
      setMessage('Costs loaded. Nothing has been sent.');
      setBusy(null);
    } catch (e) {
      fail(e);
    }
  }

  /** Mint + tape out from the operator's own wallet, then let the server read the new circuit's name from the chain. */
  async function acquireCircuit() {
    if (!acq) return;
    setError(null);
    setBusy('acquire');
    try {
      const { address } = await connect();
      if (address.toLowerCase() !== operator.toLowerCase()) throw new WalletError('FAILED', 'Switch your wallet to the signed-in operator account.');
      let tapeoutHash: `0x${string}` | null = null;
      for (const step of acq.steps) {
        setMessage(`Confirm in your wallet: ${step.label} (${step.valueOKB} OKB)`);
        const hash = await sendTx({ from: address, to: step.to, data: step.data, value: step.valueWei });
        setMessage(`Waiting for ${step.label} to be mined…`);
        const r = await waitForReceipt(hash);
        if (r !== 'success') throw new Error(`${step.label} did not succeed (${r}). Check your wallet and the chain, then try again.`);
        if (step.id === 'tapeout') tapeoutHash = hash;
      }
      if (!tapeoutHash) throw new Error('The tape-out step did not run.');
      const { name } = await post<{ name: string }>('/api/circuits/acquired', { hash: tapeoutHash, cpuNumber: acq.cpuNumber });
      setCircuit(name);
      setAcq(null);
      setMessage(`You now own ${name}. Checking what it needs before publishing…`);
      setBusy('check');
      const r = await post<CheckResult>(`/api/releases/${releaseId}/check-circuit`, { circuit: name });
      setCheck(r);
      setBusy(null);
    } catch (e) {
      fail(e);
    }
  }

  async function doPrepare() {
    setError(null);
    setBusy('prepare');
    setMessage('Building the publication plan…');
    try {
      const r = await post<CheckResult>(`/api/releases/${releaseId}/prepare`, { circuit: circuit.trim() });
      setCheck(r);
      if (r.ready && r.plan) {
        setConfirmOpen(true);
        setMessage('Plan ready. Review it before anything is sent.');
      }
      setBusy(null);
    } catch (e) {
      fail(e);
    }
  }

  async function pollUntilSettled(signal: AbortSignal) {
    setBusy('confirm');
    for (let i = 0; i < 90 && !signal.aborted; i++) {
      const r = await fetch(`/api/releases/${releaseId}/publication`);
      const j = (await r.json()) as { phase: string; detail: string; remaining: number | null };
      setMessage(j.detail);
      if (j.phase === 'confirmed' && j.remaining === 0) {
        router.refresh();
        setBusy(null);
        return;
      }
      if (j.phase === 'failed') {
        setError('A transaction failed or was reorganised away. Nothing is published until every transaction is confirmed. You can retry.');
        router.refresh();
        setBusy(null);
        return;
      }
      await new Promise((res) => setTimeout(res, 1500));
    }
    // ran out of patience: say so, and let the server state decide what the page shows next
    if (!signal.aborted) setMessage('Still waiting for the chain to confirm. Nothing is published until it does. Reload or resume to check again.');
    router.refresh();
    setBusy(null);
  }

  async function publish() {
    setConfirmOpen(false);
    setError(null);
    setBusy('publish');
    const ac = new AbortController();
    cancel.current = ac;
    try {
      const { address } = await connect();
      if (address.toLowerCase() !== operator.toLowerCase()) throw new WalletError('FAILED', 'Switch your wallet to the signed-in operator account.');
      const planRes = await fetch(`/api/releases/${releaseId}/plan`);
      const plan = (await planRes.json()) as { remaining: RemainingTx[]; error?: { message: string } };
      if (!planRes.ok) throw new Error(plan.error?.message ?? 'Could not load the plan.');
      setRows(plan.remaining.map((t) => ({ id: t.id, label: t.label, status: 'waiting' })));
      const upd = (id: string, patch: Partial<Row>) => setRows((rs) => rs.map((r) => (r.id === id ? { ...r, ...patch } : r)));
      for (const t of plan.remaining) {
        if (ac.signal.aborted) {
          setMessage('Cancelled. Transactions already sent are not undone; you can resume.');
          setBusy(null);
          router.refresh();
          return;
        }
        upd(t.id, { status: 'wallet' });
        setMessage(`Confirm in your wallet: ${t.label}`);
        let hash: `0x${string}`;
        try {
          hash = await sendTx({ from: address, to: t.to, data: t.data, value: t.value });
        } catch (e) {
          upd(t.id, { status: 'failed', error: (e as Error).message });
          throw e;
        }
        await post(`/api/releases/${releaseId}/transactions`, { txId: t.id, hash });
        upd(t.id, { status: 'mining', hash });
        setMessage(`Waiting for the transaction to be mined: ${t.label}`);
        const r = await waitForReceipt(hash, 180_000, ac.signal);
        if (r === 'cancelled') {
          setMessage('Cancelled. Transactions already sent are not undone; you can resume.');
          setBusy(null);
          router.refresh();
          return;
        }
        if (r !== 'success') {
          upd(t.id, { status: 'failed', error: r === 'reverted' ? 'The transaction reverted.' : 'The transaction was not mined in time.' });
          throw new Error(
            r === 'reverted' ? `“${t.label}” reverted on chain. Nothing from it was written. Resume to try again.` : `“${t.label}” was not mined in time. It may still confirm; check, then resume.`,
          );
        }
        upd(t.id, { status: 'done' });
      }
      await pollUntilSettled(ac.signal);
    } catch (e) {
      fail(e);
      router.refresh();
    }
  }

  const est = check?.plan ? check.plan.estGas : 0;
  const estCost = check?.plan && check.gasPriceWei ? okb(BigInt(check.plan.estGas) * BigInt(check.gasPriceWei)) : null;

  return (
    <Card aria-labelledby="pub-h">
      <CardHeader
        id="pub-h"
        title="Publish to X Layer"
        description="Your wallet signs every transaction. Fallback never holds a key. A submitted transaction is not a published release: Fallback waits for confirmed chain state."
      />
      <CardBody className="space-y-6">
        {state === 'PUBLISHING' || state === 'PUBLICATION_FAILED' ? (
          <Callout tone={state === 'PUBLICATION_FAILED' ? 'danger' : 'info'} role="status" title={state === 'PUBLICATION_FAILED' ? 'Publication failed' : 'Publication in progress'}>
            <p>
              {state === 'PUBLICATION_FAILED'
                ? 'A transaction failed or was reorganised away. Resume to send what is still missing; completed files are skipped automatically.'
                : 'Some transactions have been sent. Resume to continue, or check their status below.'}
            </p>
          </Callout>
        ) : null}

        {state !== 'PUBLISHING' ? (
          <div className="space-y-4">
            <Field
              id="circuit"
              label="Circuit to publish into"
              hint={
                <>
                  The X Layer circuit name that holds your site, like <span className="mono">27.2.2.tape</span> (circuit #27 on processor 2). You must own it and be signed in with that wallet.
                </>
              }
              error={null}
            >
              {(a) => <Input {...a} className="mono" value={circuit} onChange={(e) => setCircuit(e.target.value)} spellCheck={false} disabled={busy !== null} />}
            </Field>
            <div className="flex flex-wrap gap-3">
              <Button variant="secondary" onClick={doCheck} loading={busy === 'check'} disabled={!circuit.trim() || (busy !== null && busy !== 'check')}>
                Check circuit
              </Button>
              {check?.ready || state === 'AWAITING_PUBLICATION' || state === 'PUBLICATION_FAILED' ? (
                <Button onClick={doPrepare} loading={busy === 'prepare'} disabled={!circuit.trim() || (busy !== null && busy !== 'prepare')}>
                  Review publication plan
                </Button>
              ) : null}
            </div>
            <details className="rounded-lg border border-line p-4">
              <summary className="cursor-pointer font-medium">Don&apos;t own a circuit yet?</summary>
              <div className="mt-3 space-y-3 text-sm">
                <p className="text-muted">
                  Fallback can get you one from your own wallet: mint a transistor on an existing TapeOut processor, then tape out a one-gate circuit. You see every step and its live fee first;
                  nothing is sent until you confirm each transaction in your wallet.
                </p>
                {acq ? (
                  <div className="space-y-3">
                    <ul className="space-y-2">
                      {acq.steps.map((s) => (
                        <li key={s.id}>
                          <strong className="font-medium">{s.label}</strong>: <span className="tnum">{s.valueOKB} OKB</span>
                          <span className="block text-muted">{s.why}</span>
                        </li>
                      ))}
                    </ul>
                    <p>
                      Total fees: <strong className="tnum">{acq.totalValueOKB} OKB</strong> plus network gas. <span className="text-muted">{acq.note}</span>
                    </p>
                    <Button onClick={acquireCircuit} loading={busy === 'acquire'} disabled={busy !== null && busy !== 'acquire'}>
                      Sign in wallet and get a circuit
                    </Button>
                  </div>
                ) : (
                  <Button variant="secondary" onClick={quoteCircuit} loading={busy === 'quote'} disabled={busy !== null && busy !== 'quote'}>
                    Show steps and live fees
                  </Button>
                )}
              </div>
            </details>
          </div>
        ) : null}

        {check?.state ? (
          <div className="rounded-lg border border-line p-4">
            <KeyValue
              items={[
                { label: 'Circuit', value: <span className="mono">{check.state.name}</span> },
                { label: 'Owner', value: <span className="mono break-all">{check.state.owner}</span>, hint: 'Observed on chain' },
                { label: 'Container opened', value: check.state.opened ? 'Yes' : 'No' },
                { label: 'Name activated', value: check.state.activated ? 'Yes' : 'No' },
              ]}
            />
          </div>
        ) : null}
        {check && !check.ready && check.reason ? (
          <Callout tone="warning" role="status" title="Not ready to publish yet">
            {check.reason}
          </Callout>
        ) : null}
        {check?.setup?.steps.length ? (
          <div className="space-y-3 rounded-lg border border-line p-4">
            <h3 className="text-base font-semibold">Setup needed before publishing</h3>
            <ul className="space-y-2 text-sm">
              {check.setup.steps.map((s) => (
                <li key={s.id}>
                  <strong className="font-medium">{s.label}</strong>: <span className="tnum">{s.valueOKB} OKB</span>
                  <span className="block text-muted">{s.why}</span>
                </li>
              ))}
            </ul>
            <p className="text-sm">
              Total fees: <strong className="tnum">{check.setup.totalValueOKB} OKB</strong> plus network gas. <span className="text-muted">{check.setup.note}</span>
            </p>
            <Button onClick={runSetup} loading={busy === 'setup'} disabled={busy !== null && busy !== 'setup'}>
              Sign setup in wallet
            </Button>
          </div>
        ) : null}

        {state === 'PUBLISHING' ? (
          <div className="flex flex-wrap gap-3">
            <Button onClick={publish} loading={busy === 'publish' || busy === 'confirm'}>
              Resume publishing
            </Button>
            {busy === 'publish' ? (
              <Button variant="secondary" onClick={() => cancel.current?.abort()}>
                Cancel after current transaction
              </Button>
            ) : null}
          </div>
        ) : null}

        {rows.length ? (
          <div>
            <h3 className="mb-2 text-base font-semibold">Transactions</h3>
            <ol className="space-y-2" data-testid="tx-list">
              {rows.map((r) => (
                <li key={r.id} className="flex items-start gap-3 rounded-lg border border-line px-3 py-2 text-sm">
                  {r.status === 'done' ? (
                    <CheckCircle2 aria-hidden className="mt-0.5 size-4 text-success" />
                  ) : r.status === 'failed' ? (
                    <XCircle aria-hidden className="mt-0.5 size-4 text-danger" />
                  ) : r.status === 'waiting' ? (
                    <CircleDashed aria-hidden className="mt-0.5 size-4 text-muted" />
                  ) : (
                    <Loader2 aria-hidden className="mt-0.5 size-4 animate-spin-slow" />
                  )}
                  <span className="min-w-0">
                    <span className="block">{r.label}</span>
                    <span className="block text-xs text-muted">
                      {({ waiting: 'Waiting', wallet: 'Waiting for your wallet', mining: 'Sent, waiting to be mined', done: 'Mined', failed: 'Failed' } as const)[r.status]}
                      {r.error ? `: ${r.error}` : ''}
                      {r.hash ? (
                        <>
                          {' '}
                          · <span className="mono break-all">{r.hash}</span>
                        </>
                      ) : null}
                    </span>
                  </span>
                </li>
              ))}
            </ol>
          </div>
        ) : null}

        <LiveRegion className="text-sm text-muted">{message}</LiveRegion>
        {error ? (
          <Callout tone="danger" role="alert" title="Publishing stopped">
            {error}
          </Callout>
        ) : null}
        {busy === 'confirm' ? (
          <p className="flex items-center gap-2 text-sm text-muted">
            <Loader2 aria-hidden className="size-4 animate-spin-slow" />
            Waiting for the chain to confirm everything…
          </p>
        ) : null}
        {environment === 'fork' ? (
          <StatusBadge tone="warning" icon="flask">
            Fork test environment
          </StatusBadge>
        ) : null}
      </CardBody>

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Publish this release to X Layer?"
        confirmLabel={`Start publishing (${check?.plan?.txCount ?? 0} transactions)`}
        onConfirm={publish}
        description={
          <>
            <p>Your wallet will ask you to confirm each transaction one by one. Published files are public and cannot be deleted from the chain.</p>
            <ul className="mt-3 list-disc space-y-1 pl-5 text-ink">
              <li>
                <span className="tnum">{check?.plan?.txCount ?? 0}</span> transactions to the SiteRegistry for <span className="mono">{check?.state?.name}</span>.
              </li>
              <li>
                Estimated gas: <span className="tnum">{est.toLocaleString('en-US')}</span> units
                {estCost ? (
                  <>
                    , about <span className="tnum">{estCost} OKB</span> at the current gas price
                  </>
                ) : null}
                . <span className="text-muted">Estimate from earlier test runs, not a quote; actual cost is shown in your wallet.</span>
              </li>
              <li>Environment: {environment === 'fork' ? 'fork test environment (not mainnet)' : 'X Layer mainnet (real funds)'}.</li>
            </ul>
            {check?.overwrites?.length || check?.replaces?.length ? (
              <div className="mt-3 rounded-md border border-warning-line bg-warning-bg p-3 text-warning" data-testid="container-overwrite-warning">
                <p>
                  <strong>This container already holds files.</strong> Any earlier release’s recovery link that points here will stop matching once publishing starts.
                </p>
                {check.replaces?.length ? (
                  <p className="mt-1">
                    {check.replaces.length} file{check.replaces.length === 1 ? '' : 's'} will be replaced with different content:{' '}
                    <span className="mono break-all">{check.replaces.slice(0, 4).join(', ')}</span>
                    {check.replaces.length > 4 ? ' …' : ''}.
                  </p>
                ) : null}
                {check.overwrites?.length ? (
                  <p className="mt-1">
                    {check.overwrites.length} file{check.overwrites.length === 1 ? '' : 's'} not in this release will be removed:{' '}
                    <span className="mono break-all">{check.overwrites.slice(0, 4).join(', ')}</span>
                    {check.overwrites.length > 4 ? ' …' : ''}.
                  </p>
                ) : null}
              </div>
            ) : null}
          </>
        }
      />
      {publishing ? null : null}
    </Card>
  );
}
