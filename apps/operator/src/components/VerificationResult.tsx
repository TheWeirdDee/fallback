import { statusFor, LIMITATIONS, type OverallResult, type Reason } from '@fallback/core';
import type { VerificationEvidence } from '@fallback/chain';
import { Callout, Card, CardBody, CardHeader, CopyValue, Disclosure, KeyValue, Provenance, StatusBadge, StatusIcon } from '@fallback/ui';
import { fmtBytes } from '@/lib/labels';

const FILE_TONE: Record<string, { tone: 'success' | 'danger' | 'warning'; label: string }> = {
  MATCH: { tone: 'success', label: 'Matches' },
  HASH_MISMATCH: { tone: 'danger', label: 'Hash differs' },
  SIZE_MISMATCH: { tone: 'danger', label: 'Size differs' },
  MISSING: { tone: 'warning', label: 'Missing' },
  UNEXPECTED: { tone: 'danger', label: 'Not in manifest' },
  INCOMPLETE: { tone: 'warning', label: 'Incomplete' },
  NO_ONCHAIN_HASH: { tone: 'danger', label: 'No on-chain hash' },
  UNREADABLE: { tone: 'warning', label: 'Unreadable' },
};

export function VerificationResult({ evidence, superseded = false, checkedAtMs }: { evidence: VerificationEvidence; superseded?: boolean; checkedAtMs?: number }) {
  const s = statusFor(evidence.verdict as OverallResult, evidence.reasons as Reason[], { superseded, environment: evidence.environment });
  const checked = checkedAtMs ? new Date(checkedAtMs).toISOString() : evidence.completedAt;
  return (
    <Card aria-labelledby="ver-h">
      <CardHeader
        id="ver-h"
        title="Independent verification"
        description="Files were read back from X Layer through separate nodes and compared with the manifest. The upload buffer was not used."
        actions={
          <StatusBadge tone={s.tone} icon={s.icon}>
            {s.label}
          </StatusBadge>
        }
      />
      <CardBody className="space-y-5">
        <Callout tone={s.tone} icon={s.icon} title={s.headline} role={s.tone === 'success' ? 'status' : 'alert'}>
          <p>{s.explanation}</p>
          {s.nextSteps.length ? (
            <ul className="mt-2 list-disc pl-5">
              {s.nextSteps.map((n, i) => (
                <li key={i}>{n}</li>
              ))}
            </ul>
          ) : null}
        </Callout>
        {evidence.messages.length ? (
          <ul className="list-disc space-y-1 pl-5 text-sm text-muted">
            {evidence.messages.map((m, i) => (
              <li key={i}>{m}</li>
            ))}
          </ul>
        ) : null}
        <p className="text-sm text-muted">
          Checked{' '}
          <time dateTime={checked} className="tnum">
            {checked.replace('T', ' ').replace(/\.\d+Z$/, ' UTC')}
          </time>
          {evidence.pinnedBlock ? (
            <>
              {' '}
              at block <span className="mono">{evidence.pinnedBlock}</span>
            </>
          ) : null}
          . {evidence.environment === 'fork' ? 'Fork test environment.' : ''} A past result is not a permanent guarantee.
        </p>

        {evidence.compare ? (
          <div tabIndex={0} role="region" aria-label="Per-file verification results table (scrollable)" className="relative overflow-x-auto rounded-lg border border-line">
            <table className="w-full min-w-[40rem] text-left text-sm">
              <caption className="sr-only">Per-file verification results</caption>
              <thead className="bg-raised text-muted">
                <tr>
                  <th scope="col" className="px-4 py-2 font-medium">
                    File
                  </th>
                  <th scope="col" className="px-4 py-2 text-right font-medium">
                    Size
                  </th>
                  <th scope="col" className="px-4 py-2 font-medium">
                    SHA-256 observed on chain
                  </th>
                  <th scope="col" className="px-4 py-2 font-medium">
                    Result
                  </th>
                </tr>
              </thead>
              <tbody>
                {evidence.compare.files.map((f) => {
                  const t = FILE_TONE[f.verdict]!;
                  return (
                    <tr key={f.path} className="border-t border-line align-top">
                      <th scope="row" className="mono break-all px-4 py-2 font-normal">
                        {f.path}
                      </th>
                      <td className="tnum px-4 py-2 text-right">{f.observedSize !== undefined ? fmtBytes(f.observedSize) : '—'}</td>
                      <td className="px-4 py-2">{f.observedSha256 ? <CopyValue value={f.observedSha256} label={`SHA-256 of ${f.path}`} short /> : <span className="text-muted">—</span>}</td>
                      <td className="px-4 py-2">
                        <StatusBadge tone={t.tone} icon={t.tone === 'success' ? 'check-circle' : t.tone === 'danger' ? 'x-circle' : 'alert-triangle'}>
                          {t.label}
                        </StatusBadge>
                        {f.note && f.verdict !== 'MATCH' ? <p className="mt-1 text-xs text-muted">{f.note}</p> : null}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : null}
        <p className="flex items-start gap-2 text-sm text-muted">
          <StatusIcon icon="info" className="mt-0.5 size-4" />
          <span>{evidence.compare ? `${evidence.compare.verifiedFiles} of ${evidence.compare.expectedFiles} manifest files verified.` : 'No file comparison was possible.'}</span>
        </p>

        <Disclosure summary="Technical details: how this was checked">
          <KeyValue
            items={[
              {
                label: (
                  <>
                    Environment
                    <Provenance kind="observed" />
                  </>
                ),
                value: evidence.environmentLabel || evidence.environment,
              },
              {
                label: (
                  <>
                    Chain ID
                    <Provenance kind="observed" />
                  </>
                ),
                value: <span className="mono">{evidence.chainId}</span>,
                hint: 'Each node was asked eth_chainId before any read; nodes on another chain are excluded.',
              },
              {
                label: (
                  <>
                    Read path
                    <Provenance kind="derived" />
                  </>
                ),
                value: evidence.readPath,
              },
              {
                label: (
                  <>
                    Nodes
                    <Provenance kind="observed" />
                  </>
                ),
                value: (
                  <ul className="space-y-1">
                    {evidence.nodes.map((n) => (
                      <li key={n.url} className="break-all">
                        <span className="mono">{n.url}</span> · operator <span className="mono">{n.operator}</span> ·{' '}
                        {n.ok ? (n.excluded ? `excluded: ${n.error}` : `chain ${n.chainId}`) : `unreachable (${n.error})`}
                      </li>
                    ))}
                  </ul>
                ),
                hint: 'A read is accepted only when at least two different operators return exactly the same answer.',
              },
              {
                label: (
                  <>
                    Pinned block
                    <Provenance kind="observed" />
                  </>
                ),
                value: <span className="mono tnum">{evidence.pinnedBlock ?? '—'}</span>,
                hint: `All reads used this single block. Safe block: ${evidence.safeBlock ?? 'unknown'} (${evidence.finality}).`,
              },
              {
                label: (
                  <>
                    SiteRegistry implementation
                    <Provenance kind="observed" />
                  </>
                ),
                value: evidence.implementations.registry ? (
                  <span className="mono break-all">
                    {evidence.implementations.registry.observed} {evidence.implementations.registry.ok ? '(pinned, accepted)' : '(NOT accepted)'}
                  </span>
                ) : (
                  '—'
                ),
              },
              {
                label: (
                  <>
                    Payment contract implementation
                    <Provenance kind="observed" />
                  </>
                ),
                value: evidence.implementations.binding ? (
                  <span className="mono break-all">
                    {evidence.implementations.binding.observed} {evidence.implementations.binding.ok ? '(pinned, accepted)' : '(NOT accepted)'}
                  </span>
                ) : (
                  '—'
                ),
              },
              {
                label: (
                  <>
                    Factory implementation
                    <Provenance kind="observed" />
                  </>
                ),
                value: evidence.implementations.factory ? (
                  <span className="mono break-all">
                    {evidence.implementations.factory.observed}
                    {evidence.implementations.factory.drift ? ' (differs from the upstream-pinned value)' : ''}
                  </span>
                ) : (
                  '—'
                ),
                hint: 'Recorded for transparency; site reads do not depend on it.',
              },
              {
                label: (
                  <>
                    Manifest digest
                    <Provenance kind="derived" />
                  </>
                ),
                value: (
                  <div className="space-y-1">
                    <div>
                      Approved: <CopyValue value={evidence.manifest.expectedDigest} label="approved manifest digest" />
                    </div>
                    <div>Read from chain: {evidence.manifest.observedDigest ? <CopyValue value={evidence.manifest.observedDigest} label="manifest digest read from chain" /> : '—'}</div>
                  </div>
                ),
              },
              {
                label: (
                  <>
                    Cross-check
                    <Provenance kind="observed" />
                  </>
                ),
                value: evidence.crossCheck.performed
                  ? evidence.crossCheck.agrees
                    ? 'A second read path (single node, different library) agreed.'
                    : (evidence.crossCheck.detail ?? 'Did not agree.')
                  : 'Not performed',
              },
            ]}
          />
        </Disclosure>
        {evidence.verdict === 'MATCH' ? (
          <Disclosure summary="What this result does not mean">
            <ul className="list-disc space-y-1 pl-5 text-sm">
              {LIMITATIONS.map((l) => (
                <li key={l}>{l}</li>
              ))}
            </ul>
          </Disclosure>
        ) : null}
      </CardBody>
    </Card>
  );
}
