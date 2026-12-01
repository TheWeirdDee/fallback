import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Download } from 'lucide-react';
import { approvalMessage, type ApprovalClaim } from '@fallback/core';
import type { VerificationEvidence } from '@fallback/chain';
import { Button, Callout, Card, CardBody, CardHeader, CopyValue, Disclosure, KeyValue, PageHeader, Provenance, StatusBadge } from '@fallback/ui';
import { approvalOf, eventsOf, getRelease, latestRun, ServiceError, txsOf } from '@/lib/service';
import { requireOperatorPage } from '@/lib/server-session';
import { fmtTime, STATE_LABEL } from '@/lib/labels';
import { VerificationResult } from '@/components/VerificationResult';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Release evidence' };

const PHASE_TONE: Record<string, 'success' | 'warning' | 'danger' | 'info'> = {
  confirmed: 'success',
  included: 'info',
  pending: 'warning',
  submitted: 'info',
  reverted: 'danger',
  reorged: 'danger',
  unknown: 'warning',
};

export default async function EvidencePage({ params }: { params: Promise<{ id: string }> }) {
  await requireOperatorPage();
  const { id } = await params;
  let r;
  try {
    r = getRelease(id);
  } catch (e) {
    if (e instanceof ServiceError && e.status === 404) notFound();
    throw e;
  }
  const txs = txsOf(id);
  const run = latestRun(id);
  const evidence = run?.evidence_json ? (JSON.parse(run.evidence_json) as VerificationEvidence) : null;
  const ap = approvalOf(id);
  const events = eventsOf(id);
  const label = STATE_LABEL[r.state];
  const explorer = r.environment === 'mainnet' ? (h: string) => `https://www.okx.com/web3/explorer/xlayer/tx/${h}` : null;

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow={
          <Link href={`/app/releases/${id}`} className="text-sm">
            ← Back to release
          </Link>
        }
        title="Release evidence"
        description="Facts are labelled by where they came from: supplied by the operator, computed here, or observed on chain."
        actions={
          <div className="flex flex-wrap items-center gap-3">
            <StatusBadge tone={label.tone} icon={label.icon}>
              {label.label}
            </StatusBadge>
            <Button asChild variant="secondary" size="sm">
              <a href={`/api/releases/${id}/evidence`} download>
                <Download aria-hidden className="size-4" />
                Download JSON
              </a>
            </Button>
          </div>
        }
      />

      <Card aria-labelledby="id-h">
        <CardHeader id="id-h" title="Release identity" />
        <CardBody>
          <KeyValue
            items={[
              {
                label: (
                  <>
                    Version
                    <Provenance kind="supplied" />
                  </>
                ),
                value: <span className="mono">{r.version}</span>,
              },
              {
                label: (
                  <>
                    Source commit
                    <Provenance kind="supplied" />
                  </>
                ),
                value: r.source_commit ? <span className="mono">{r.source_commit}</span> : 'Not provided',
              },
              {
                label: (
                  <>
                    Environment
                    <Provenance kind="supplied" />
                  </>
                ),
                value: r.environment === 'mainnet' ? 'X Layer mainnet' : 'Fork test environment · not X Layer mainnet',
              },
              {
                label: (
                  <>
                    Chain ID
                    <Provenance kind="observed" />
                  </>
                ),
                value: <span className="mono">{r.chain_id}</span>,
              },
              {
                label: (
                  <>
                    Circuit name
                    <Provenance kind="supplied" />
                  </>
                ),
                value: r.name ? <span className="mono">{r.name}</span> : '—',
              },
              {
                label: (
                  <>
                    Registry (SiteRegistry proxy)
                    <Provenance kind="derived" />
                  </>
                ),
                value: r.registry ? <CopyValue value={r.registry} label="registry address" /> : '—',
                hint: 'Pinned in Fallback; see Settings.',
              },
              {
                label: (
                  <>
                    Container (site) address
                    <Provenance kind="observed" />
                  </>
                ),
                value: r.container ? <CopyValue value={r.container} label="container address" /> : '—',
              },
              {
                label: (
                  <>
                    Circuit contract
                    <Provenance kind="observed" />
                  </>
                ),
                value: r.circuits ? <CopyValue value={r.circuits} label="circuit contract address" /> : '—',
              },
              {
                label: (
                  <>
                    Manifest digest
                    <Provenance kind="derived" />
                  </>
                ),
                value: r.manifest_digest ? <CopyValue value={r.manifest_digest} label="manifest digest" /> : '—',
                hint: 'Application digest of the canonical manifest. Not an on-chain file hash.',
              },
              {
                label: (
                  <>
                    Release digest
                    <Provenance kind="derived" />
                  </>
                ),
                value: r.release_digest ? <CopyValue value={r.release_digest} label="release digest" /> : '—',
              },
              {
                label: (
                  <>
                    Release id
                    <Provenance kind="derived" />
                  </>
                ),
                value: r.release_id ? <CopyValue value={r.release_id} label="release id" /> : '—',
              },
            ]}
          />
        </CardBody>
      </Card>

      <Card aria-labelledby="tx-h">
        <CardHeader id="tx-h" title="Publication transactions" description="Hashes the wallet reported. A hash alone is not a published release: only confirmed chain state counts." />
        {txs.length === 0 ? (
          <CardBody>
            <p className="text-sm text-muted">No transactions were sent for this release.</p>
          </CardBody>
        ) : (
          <div tabIndex={0} role="region" aria-label="Publication transactions table (scrollable)" className="relative overflow-x-auto">
            <table className="w-full min-w-[40rem] text-left text-sm">
              <caption className="sr-only">Publication transactions</caption>
              <thead className="border-b border-line text-muted">
                <tr>
                  <th scope="col" className="px-5 py-3 font-medium">
                    Step
                  </th>
                  <th scope="col" className="px-5 py-3 font-medium">
                    Transaction hash
                  </th>
                  <th scope="col" className="px-5 py-3 font-medium">
                    Block
                  </th>
                  <th scope="col" className="px-5 py-3 font-medium">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody>
                {txs.map((t) => (
                  <tr key={t.tx_id + t.hash} className="border-b border-line align-top last:border-0">
                    <th scope="row" className="mono break-all px-5 py-3 font-normal">
                      {t.tx_id}
                    </th>
                    <td className="px-5 py-3">
                      <CopyValue value={t.hash} label="transaction hash" short />
                      {explorer ? (
                        <a className="ml-1 text-sm" href={explorer(t.hash)} target="_blank" rel="noopener noreferrer">
                          Explorer<span className="sr-only"> (new tab)</span>
                        </a>
                      ) : null}
                    </td>
                    <td className="mono tnum px-5 py-3">{t.block_number ?? '—'}</td>
                    <td className="px-5 py-3">
                      <StatusBadge tone={PHASE_TONE[t.phase] ?? 'info'} icon={t.phase === 'confirmed' ? 'check-circle' : t.phase === 'reverted' || t.phase === 'reorged' ? 'x-circle' : 'loader'}>
                        {t.phase}
                      </StatusBadge>
                      {t.explanation ? <p className="mt-1 max-w-xs text-xs text-muted">{t.explanation}</p> : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {evidence ? (
        <VerificationResult evidence={evidence} superseded={r.state === 'SUPERSEDED'} checkedAtMs={run?.completed_at ?? undefined} />
      ) : (
        <Callout tone="info" title="Not verified yet">
          No independent verification has run for this release.
        </Callout>
      )}

      <Card aria-labelledby="ap-h">
        <CardHeader id="ap-h" title="Approval" />
        <CardBody>
          {ap ? (
            <div className="space-y-4">
              <KeyValue
                items={[
                  {
                    label: (
                      <>
                        Approver
                        <Provenance kind="observed" />
                      </>
                    ),
                    value: <CopyValue value={ap.approver} label="approver address" />,
                    hint: 'Recovered from the signature; must equal the configured operator.',
                  },
                  { label: 'Policy', value: <span className="mono">{ap.policy}</span> },
                  { label: 'Approved at', value: <span className="tnum">{fmtTime(ap.created_at)}</span> },
                  { label: 'Nonce (single use)', value: <CopyValue value={ap.nonce} label="approval nonce" /> },
                  { label: 'Signature', value: <CopyValue value={ap.signature} label="approval signature" short /> },
                ]}
              />
              <Disclosure summary="Exact text that was signed">
                <pre className="mono relative overflow-x-auto whitespace-pre-wrap break-words text-xs">{approvalMessage(JSON.parse(ap.claim_json) as ApprovalClaim)}</pre>
              </Disclosure>
              <p className="text-sm text-muted">
                This is an offchain signed approval. It records that this key approved these files at this location. It is not an onchain anchor and not a statement that the code is safe.
              </p>
            </div>
          ) : (
            <p className="text-sm text-muted">This release has not been approved.</p>
          )}
        </CardBody>
      </Card>

      <Card aria-labelledby="ev-h">
        <CardHeader id="ev-h" title="Event history" description="Append-only. Entries are never edited or removed." />
        <CardBody>
          <ol className="space-y-2 text-sm">
            {events.map((e) => (
              <li key={e.seq} className="flex flex-wrap gap-x-3 gap-y-1">
                <time className="tnum text-muted">{fmtTime(e.at)}</time>
                <span className="font-medium">{e.type}</span>
                {e.to_state ? (
                  <span className="text-muted">
                    {e.from_state ?? '—'} → {e.to_state}
                  </span>
                ) : null}
              </li>
            ))}
          </ol>
        </CardBody>
      </Card>
    </div>
  );
}
