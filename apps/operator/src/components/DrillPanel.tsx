'use client';
import * as React from 'react';
import { Button, Callout, Card, CardBody, CardHeader, LiveRegion, StatusBadge } from '@fallback/ui';

interface Result {
  id: string;
  mode: 'normal' | 'altered' | 'down';
  startedAt: number;
  completedAt: number;
  origin: { verdict: 'MATCH' | 'DIFFERENT' | 'UNREACHABLE'; files: Array<{ path: string; result: string }>; differing: number; unreachable: number };
  recovery: { verdict: string; reasons: string[]; verified: number; expected: number; pinnedBlock: number | null; messages: string[] };
  events: Array<{ at: number; label: string; kind: 'control' | 'observation' }>;
}
export interface ReleaseOption {
  id: string;
  version: string;
  state: string;
}

const MODES = [
  { mode: 'normal', label: 'Ordinary origin serves the approved files', help: 'Both checks should match.' },
  { mode: 'altered', label: 'Simulate a changed file on the ordinary origin', help: 'A harmless, labelled alteration of the test fixture.' },
  { mode: 'down', label: 'Simulate the ordinary origin being offline', help: 'The fixture returns an error.' },
] as const;
const time = (ms: number) => new Date(ms).toISOString().slice(11, 19) + ' UTC';

export function DrillPanel({ releases, last }: { releases: ReleaseOption[]; last: Result | null }) {
  const [releaseId, setReleaseId] = React.useState(releases[0]?.id ?? '');
  const [busy, setBusy] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [result, setResult] = React.useState<Result | null>(last);

  async function run(mode: string) {
    setBusy(mode);
    setError(null);
    try {
      const r = await fetch('/api/drill', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ releaseId, mode }) });
      const j = (await r.json()) as Result & { error?: { message: string } };
      if (!r.ok) throw new Error(j.error?.message ?? 'The drill could not run.');
      setResult(j);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'The drill failed.');
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="space-y-6">
      <Callout tone="warning" icon="flask" title="Controlled test · simulated changes only">
        <p>
          This drill uses a harmless test fixture that stands in for your ordinary website. The “change” and “outage” are simulated on that fixture. Nothing here represents a real attack or affects
          any real site.
        </p>
      </Callout>
      {releases.length === 0 ? (
        <Callout tone="info" title="No release is ready for a drill">
          A drill needs a release that has been independently verified or approved.
        </Callout>
      ) : (
        <Card as="div">
          <CardBody className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="drill-release" className="block text-sm font-medium">
                Release to drill
              </label>
              <select
                id="drill-release"
                value={releaseId}
                onChange={(e) => setReleaseId(e.target.value)}
                disabled={!!busy}
                className="min-h-11 w-full max-w-sm rounded-md border border-control bg-surface px-3"
              >
                {releases.map((r) => (
                  <option key={r.id} value={r.id}>
                    Version {r.version} · {r.state.toLowerCase().replace(/_/g, ' ')}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              {MODES.map((m) => (
                <div key={m.mode} className="flex flex-col justify-between gap-3 rounded-lg border border-line p-4">
                  <div>
                    <p className="font-medium">{m.label}</p>
                    <p className="mt-1 text-sm text-muted">{m.help}</p>
                  </div>
                  <Button variant="secondary" onClick={() => run(m.mode)} loading={busy === m.mode} disabled={!!busy && busy !== m.mode}>
                    Run this test
                  </Button>
                </div>
              ))}
            </div>
            <LiveRegion className="text-sm text-muted">{busy ? 'Probing the test fixture and reading the release from the chain…' : ''}</LiveRegion>
            {error ? (
              <Callout tone="danger" role="alert" title="The drill could not run">
                {error}
              </Callout>
            ) : null}
          </CardBody>
        </Card>
      )}

      {result ? (
        <section aria-labelledby="drill-result-h" className="space-y-4" data-testid="drill-result" data-mode={result.mode}>
          <h2 id="drill-result-h" className="text-lg font-semibold">
            Result of the last test <span className="text-sm font-normal text-muted">(controlled test, {time(result.completedAt)})</span>
          </h2>
          <div className="grid gap-4 md:grid-cols-2">
            <Card aria-labelledby="ord-h">
              <CardHeader
                id="ord-h"
                level={3}
                title="Ordinary origin (test fixture)"
                actions={
                  result.origin.verdict === 'MATCH' ? (
                    <StatusBadge tone="success" icon="check-circle">
                      Files match
                    </StatusBadge>
                  ) : result.origin.verdict === 'UNREACHABLE' ? (
                    <StatusBadge tone="warning" icon="wifi-off">
                      Unreachable
                    </StatusBadge>
                  ) : (
                    <StatusBadge tone="danger" icon="x-circle">
                      File mismatch
                    </StatusBadge>
                  )
                }
              />
              <CardBody className="text-sm" data-testid="origin-result" data-verdict={result.origin.verdict}>
                <p>
                  {result.origin.verdict === 'MATCH'
                    ? 'Every file returned over HTTP has the approved hash.'
                    : result.origin.verdict === 'UNREACHABLE'
                      ? 'The fixture did not return the files.'
                      : `${result.origin.differing} of ${result.origin.files.length} files differ from the approved manifest.`}
                </p>
                <p className="mt-2 text-muted">Observed by an HTTP probe of the test fixture. This is a service observation, not cryptographic proof of anything about a real origin.</p>
              </CardBody>
            </Card>
            <Card aria-labelledby="rec-h">
              <CardHeader
                id="rec-h"
                level={3}
                title="Independent recovery"
                actions={
                  result.recovery.verdict === 'MATCH' ? (
                    <StatusBadge tone="success" icon="check-circle">
                      Files match the recorded manifest
                    </StatusBadge>
                  ) : (
                    <StatusBadge tone="warning" icon="help-circle">
                      Cannot independently confirm
                    </StatusBadge>
                  )
                }
              />
              <CardBody className="text-sm" data-testid="recovery-result" data-verdict={result.recovery.verdict}>
                <p>
                  {result.recovery.verdict === 'MATCH'
                    ? `${result.recovery.verified} of ${result.recovery.expected} files read from the chain match the recorded release${result.recovery.pinnedBlock ? ` at block ${result.recovery.pinnedBlock}` : ''}.`
                    : (result.recovery.messages[0] ?? 'The chain could not be read reliably.')}
                </p>
                <p className="mt-2 text-muted">Recovery does not depend on the ordinary origin.</p>
              </CardBody>
            </Card>
          </div>
          <Card aria-labelledby="tl-h">
            <CardHeader id="tl-h" level={3} title="Timeline of what actually happened" description="Each line is a recorded control action or a real observation." />
            <CardBody>
              <ol className="space-y-2 text-sm" data-testid="drill-timeline">
                {result.events.map((e, i) => (
                  <li key={i} className="flex flex-wrap gap-x-3">
                    <time className="tnum text-muted">{time(e.at)}</time>
                    <span className={e.kind === 'control' ? 'text-muted' : 'font-medium'}>
                      {e.kind === 'control' ? 'Controlled action: ' : 'Observed: '}
                      {e.label}
                    </span>
                  </li>
                ))}
              </ol>
            </CardBody>
          </Card>
        </section>
      ) : null}
    </div>
  );
}
