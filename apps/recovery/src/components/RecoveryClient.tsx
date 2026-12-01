'use client';
import * as React from 'react';
import { ArrowLeft, ExternalLink, RefreshCw, ShieldAlert } from 'lucide-react';
import {
  CHECKING_STATUS,
  claimFromPayload,
  decodeRecoveryPayload,
  LIMITATIONS,
  statusFor,
  verifyApproval,
  type OverallResult,
  type Reason,
  type RecoveryPayload,
  type StatusView,
} from '@fallback/core';
import { chainConfig, verifyRelease, type VerificationEvidence } from '@fallback/chain/browser';
import { Button, Callout, ConfirmDialog, CopyValue, Disclosure, KeyValue, LiveRegion, Skeleton, StatusBadge, StatusIcon } from '@fallback/ui';
import { KNOWN_APPROVERS, RPC_URLS } from '@/lib/config';
import { createRenderer, SANDBOX, FRAME_CSP, type SiteFile } from '@/lib/site-render';

/** `approver` is set only after the approval signature has been verified; `recognized` only when a configured allow-list contains it. */
type Outcome = { payload: RecoveryPayload | null; status: StatusView; evidence: VerificationEvidence | null; approver: string | null; recognized: boolean; checkedAt: string };
type Frame = { kind: 'doc'; html: string; path: string } | { kind: 'url'; url: string; path: string };

const fmt = (iso: string) => iso.replace('T', ' ').replace(/\.\d+Z$/, ' UTC');
const short = (a: string) => `${a.slice(0, 6)}…${a.slice(-4)}`;

export function RecoveryClient() {
  const [phase, setPhase] = React.useState<'checking' | 'done' | 'viewing'>('checking');
  const [slow, setSlow] = React.useState(false);
  const [out, setOut] = React.useState<Outcome | null>(null);
  const [frame, setFrame] = React.useState<Frame | null>(null);
  const [external, setExternal] = React.useState<string | null>(null);
  const [blocked, setBlocked] = React.useState<string[]>([]);
  const filesRef = React.useRef<SiteFile[]>([]);
  const rendererRef = React.useRef<ReturnType<typeof createRenderer> | null>(null);
  const iframeRef = React.useRef<HTMLIFrameElement>(null);
  const runId = React.useRef(0);
  const headingRef = React.useRef<HTMLHeadingElement>(null);

  const check = React.useCallback(async () => {
    const id = ++runId.current;
    setPhase('checking');
    setOut(null);
    setFrame(null);
    setSlow(false);
    const slowTimer = setTimeout(() => {
      if (runId.current === id) setSlow(true);
    }, 10_000);
    const done = (o: Omit<Outcome, 'checkedAt'> & { checkedAt?: string }) => {
      if (runId.current !== id) return;
      setOut({ ...o, checkedAt: o.checkedAt ?? new Date().toISOString() });
      setPhase('done');
    };
    try {
      const token = window.location.hash.replace(/^#/, '');
      const dec = decodeRecoveryPayload(token);
      if (!dec.ok) return done({ payload: null, evidence: null, approver: null, recognized: false, status: statusFor('INCONCLUSIVE', ['LINK_INVALID']) });
      const p = dec.payload;
      // Before the signature is verified, nothing about the approver may be asserted: the address is just text in the link.
      const fail = (reason: Reason, signer: string | null = null) => done({ payload: p, evidence: null, approver: signer, recognized: false, status: statusFor('INCONCLUSIVE', [reason]) });
      if (p.env !== (process.env.NEXT_PUBLIC_FALLBACK_ENV === 'fork' ? 'fork' : 'mainnet')) return fail('ENVIRONMENT_MISMATCH');
      const sig = await verifyApproval(claimFromPayload(p), p.signature as `0x${string}`, p.approver);
      if (!sig.ok) return fail('APPROVAL_INVALID');
      const recognized = !!KNOWN_APPROVERS && KNOWN_APPROVERS.includes(sig.signer.toLowerCase());
      if (KNOWN_APPROVERS && !recognized) return fail('PUBLISHER_NOT_RECOGNIZED', sig.signer);

      const files: SiteFile[] = [];
      const ev = await verifyRelease(
        { chainId: p.chainId, registry: p.registry, container: p.container, circuits: p.circuits, tokenId: p.tokenId, name: p.name, manifestDigest: p.manifestDigest },
        { config: chainConfig(p.env, RPC_URLS), onVerifiedFile: (path, bytes, contentType) => files.push({ path, bytes, contentType }) },
      );
      if (runId.current !== id) return;
      filesRef.current = ev.verdict === 'MATCH' ? files : [];
      done({ payload: p, evidence: ev, approver: sig.signer, recognized, status: statusFor(ev.verdict as OverallResult, ev.reasons as Reason[]), checkedAt: ev.completedAt });
    } catch {
      done({ payload: null, evidence: null, approver: null, recognized: false, status: statusFor('INCONCLUSIVE', ['UNKNOWN']) });
    } finally {
      clearTimeout(slowTimer);
    }
  }, []);

  React.useEffect(() => {
    // Subscribes to an external system (the URL fragment) and starts the chain check it describes; check() resets UI state first.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void check();
    const onHash = () => {
      void check();
    };
    window.addEventListener('hashchange', onHash);
    return () => {
      window.removeEventListener('hashchange', onHash);
      // runId is a plain counter ref, not a DOM ref: the latest value is intended
      // eslint-disable-next-line react-hooks/exhaustive-deps
      runId.current++;
      rendererRef.current?.revoke();
    };
  }, [check]);

  React.useEffect(() => {
    if (phase === 'done') headingRef.current?.focus();
  }, [phase]);

  function openCopy() {
    const ev = out?.evidence;
    const m = ev?.manifestFromChain;
    if (!ev || ev.verdict !== 'MATCH' || !m) return;
    rendererRef.current?.revoke();
    const r = createRenderer(filesRef.current);
    rendererRef.current = r;
    const page = r.render(m.entryPath);
    if (!page) return;
    setBlocked(r.blocked());
    setFrame({ kind: 'doc', html: page.html, path: m.entryPath });
    setPhase('viewing');
  }

  // the framed page can only ask the portal to navigate within verified files or to confirm an external link
  React.useEffect(() => {
    if (phase !== 'viewing') return;
    const onMsg = (e: MessageEvent) => {
      if (e.source !== iframeRef.current?.contentWindow) return;
      const d = e.data as { fb?: string; path?: string; url?: string } | null;
      const r = rendererRef.current;
      if (!d || !r) return;
      if (d.fb === 'nav' && typeof d.path === 'string' && r.has(d.path)) {
        const lower = d.path.toLowerCase();
        if (/\.html?$/.test(lower)) {
          const pg = r.render(d.path);
          if (pg) {
            setFrame({ kind: 'doc', html: pg.html, path: d.path });
            setBlocked(r.blocked());
          }
        } else {
          const u = r.urlFor(d.path);
          if (u) setFrame({ kind: 'url', url: u, path: d.path });
        }
      } else if (d.fb === 'ext' && typeof d.url === 'string') {
        setExternal(d.url);
      }
    };
    window.addEventListener('message', onMsg);
    return () => window.removeEventListener('message', onMsg);
  }, [phase]);

  if (phase === 'checking') {
    return (
      <div className="space-y-6" data-testid="checking">
        <p className="font-mono text-sm uppercase tracking-[0.18em] text-accent-night">Recovery check</p>
        <h1 ref={headingRef} tabIndex={-1} className="font-display text-4xl font-semibold tracking-tight text-on-night outline-none sm:text-5xl">
          Checking this release
        </h1>
        <Callout tone="info" icon="loader" role="status" title={CHECKING_STATUS.headline}>
          {CHECKING_STATUS.explanation}
        </Callout>
        <LiveRegion className="text-sm text-on-night-muted">
          {slow ? 'This is taking longer than usual. Public chain nodes can be slow. You can keep waiting.' : 'Reading files from independent chain nodes…'}
        </LiveRegion>
        <div className="space-y-3 opacity-20" aria-hidden>
          <Skeleton className="h-6 w-2/3" />
          <Skeleton className="h-6 w-1/2" />
          <Skeleton className="h-28 w-full" />
        </div>
      </div>
    );
  }

  if (!out) return null;
  const { payload: p, status, evidence: ev } = out;

  if (phase === 'viewing' && p && frame) {
    return (
      <div className="-mx-4 -my-8 sm:-mx-6 sm:-my-12" data-testid="viewer">
        <div className="border-b border-success-line bg-success-bg px-4 py-3 text-success sm:px-6">
          <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-3">
            <p className="flex items-start gap-2 text-sm font-medium">
              <StatusIcon icon="check-circle" className="mt-0.5 size-4" />
              <span>
                <span data-testid="viewer-strip">
                  Recovery copy of {p.publisher}, version {p.version}
                </span>{' '}
                · Files match the recorded manifest · checked <time dateTime={out.checkedAt}>{fmt(out.checkedAt)}</time>
              </span>
            </p>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setPhase('done');
                setFrame(null);
                rendererRef.current?.revoke();
              }}
            >
              <ArrowLeft aria-hidden className="size-4" />
              Exit recovery copy
            </Button>
          </div>
        </div>
        <div className="border-b border-warning-line bg-warning-bg px-4 py-2 text-sm text-warning sm:px-6" role="note">
          <p className="mx-auto max-w-3xl">
            <strong>Partial functionality.</strong> This is a static copy. Anything that needs the original servers, accounts or APIs will not work. Network access and wallets are blocked here.
            {blocked.length ? ` ${blocked.length} reference${blocked.length === 1 ? '' : 's'} to other sites ${blocked.length === 1 ? 'was' : 'were'} blocked.` : ''}
          </p>
        </div>
        <iframe
          key={frame.kind + frame.path}
          ref={iframeRef}
          title={`Recovery copy of ${p.publisher}, page ${frame.path}`}
          sandbox={SANDBOX}
          referrerPolicy="no-referrer"
          allow=""
          {...(frame.kind === 'doc' ? { srcDoc: frame.html } : { src: frame.url })}
          {...({ csp: FRAME_CSP } as Record<string, string>)}
          className="block h-[70dvh] w-full border-0 bg-surface"
          data-testid="viewer-frame"
        />
        <ConfirmDialog
          open={external !== null}
          onOpenChange={(o) => {
            if (!o) setExternal(null);
          }}
          title="Leave the recovery copy?"
          confirmLabel="Open in a new tab"
          onConfirm={() => {
            if (external) window.open(external, '_blank', 'noopener,noreferrer');
            setExternal(null);
          }}
          description={
            <>
              <p>This copy blocks links to other sites. You can open it in a new tab, outside the verified copy:</p>
              <p className="mono mt-2 break-all text-ink">{external}</p>
              <p className="mt-2">Nothing at that address has been checked by Fallback.</p>
            </>
          }
        />
      </div>
    );
  }

  const openable = status.openable && !!ev?.manifestFromChain;
  return (
    <div className="space-y-8">
      <div>
        {p ? <p className="font-mono text-sm uppercase tracking-[0.18em] text-accent-night">Recovery page for</p> : null}
        <h1 ref={headingRef} tabIndex={-1} className="mt-2 font-display text-4xl font-semibold tracking-tight text-on-night outline-none sm:text-5xl">
          {p ? p.publisher : 'This link cannot be used'}
        </h1>
        {p ? (
          <p className="mt-3 text-base text-on-night-muted">
            Release version <span className="mono">{p.version}</span> · <span className="mono">{p.name}</span>
          </p>
        ) : null}
      </div>

      <section
        aria-labelledby="result-h"
        className="space-y-4 rounded-2xl border border-hair-strong bg-surface p-5 text-ink shadow-[0_30px_80px_-40px_rgba(0,0,0,0.9)] sm:p-7"
        data-testid="result"
        data-status={status.key}
      >
        <h2 id="result-h" className="sr-only">
          Result of the check
        </h2>
        <Callout
          tone={status.tone}
          icon={status.icon}
          role={status.tone === 'success' ? 'status' : 'alert'}
          title={
            <span className="flex flex-wrap items-center gap-2">
              <StatusBadge tone={status.tone} icon={status.icon}>
                {status.label}
              </StatusBadge>
            </span>
          }
        >
          {status.headline !== status.label ? <p className="text-base font-semibold">{status.headline}</p> : null}
          <p className={status.headline !== status.label ? 'mt-1' : ''}>{status.explanation}</p>
          {status.nextSteps.length && !status.openable ? (
            <ul className="mt-2 list-disc pl-5">
              {status.nextSteps.map((n, i) => (
                <li key={i}>{n}</li>
              ))}
            </ul>
          ) : null}
        </Callout>
        <p className="text-sm text-muted">
          Checked{' '}
          <time dateTime={out.checkedAt} className="tnum">
            {fmt(out.checkedAt)}
          </time>
          . This is the state at that moment, not a permanent guarantee.
        </p>
        {p && out.approver ? (
          <p className="text-sm" data-testid="approval-line">
            <strong className="font-semibold">{out.recognized ? 'Signed by a publisher this page recognises' : 'Approval signature is valid'}</strong>{' '}
            <span className="text-muted">
              · signed by{' '}
              <span className="mono" title={out.approver}>
                {short(out.approver)}
              </span>
              .{' '}
              {out.recognized
                ? 'That address is on the list of publishers this recovery page was configured with.'
                : 'This page cannot confirm who controls that address: check it matches the address the publisher announced.'}
            </span>
          </p>
        ) : null}
        <div className="flex flex-wrap gap-3">
          {openable ? (
            <Button size="lg" onClick={openCopy} data-testid="open-copy">
              <ExternalLink aria-hidden className="size-5" />
              Open recovery version
            </Button>
          ) : null}
          {!status.openable ? (
            <Button size="lg" variant={openable ? 'secondary' : 'primary'} onClick={() => void check()}>
              <RefreshCw aria-hidden className="size-5" />
              Check again
            </Button>
          ) : (
            <Button size="lg" variant="secondary" onClick={() => void check()}>
              <RefreshCw aria-hidden className="size-4" />
              Check again
            </Button>
          )}
        </div>
      </section>

      {p ? (
        <section aria-labelledby="mean-h" className="space-y-3 rounded-2xl border border-hair-strong bg-surface p-5 text-ink shadow-[0_30px_80px_-40px_rgba(0,0,0,0.9)] sm:p-7">
          <h2 id="mean-h" className="text-lg font-semibold">
            What this means
          </h2>
          <ul className="max-w-prose list-disc space-y-2 pl-5 text-base">
            {LIMITATIONS.map((l) => (
              <li key={l}>{l}</li>
            ))}
          </ul>
          <Callout tone="warning" icon="alert-triangle" title="Partial functionality">
            <p>If the original site relies on servers, accounts or APIs, those parts will be unavailable in the recovery copy. The page will say so when you open it.</p>
          </Callout>
        </section>
      ) : null}

      {p ? (
        <Disclosure summary="Technical details and evidence">
          <div className="space-y-5">
            <KeyValue
              items={[
                { label: 'Environment', value: ev?.environmentLabel ?? (p.env === 'fork' ? 'Fork test environment · not X Layer mainnet' : 'X Layer mainnet') },
                { label: 'Chain ID', value: <span className="mono">{p.chainId}</span> },
                { label: 'On-chain name', value: <span className="mono">{p.name}</span> },
                { label: 'Container (site) address', value: <CopyValue value={p.container} label="container address" /> },
                { label: 'Circuit contract', value: <CopyValue value={p.circuits} label="circuit contract address" /> },
                { label: 'Registry', value: <CopyValue value={p.registry} label="registry address" /> },
                { label: 'Approved manifest digest', value: <CopyValue value={p.manifestDigest} label="manifest digest" /> },
                { label: 'Approver', value: <CopyValue value={p.approver} label="approver address" /> },
                { label: 'Approval signature', value: <CopyValue value={p.signature} label="approval signature" short /> },
                ...(ev?.pinnedBlock ? [{ label: 'Block read', value: <span className="mono tnum">{ev.pinnedBlock}</span> }] : []),
                ...(ev
                  ? [
                      {
                        label: 'Nodes',
                        value: (
                          <ul className="space-y-1">
                            {ev.nodes.map((n) => (
                              <li key={n.url} className="break-all">
                                <span className="mono">{n.url}</span> ({n.ok ? (n.excluded ? 'excluded: wrong chain' : 'responded') : 'did not respond'})
                              </li>
                            ))}
                          </ul>
                        ),
                      },
                    ]
                  : []),
              ]}
            />
            {ev?.compare ? (
              <div tabIndex={0} role="region" aria-label="Per-file results table (scrollable)" className="relative overflow-x-auto rounded-lg border border-line">
                <table className="w-full min-w-[28rem] text-left text-sm">
                  <caption className="sr-only">Per-file results</caption>
                  <thead className="bg-raised text-muted">
                    <tr>
                      <th scope="col" className="px-3 py-2 font-medium">
                        File
                      </th>
                      <th scope="col" className="px-3 py-2 font-medium">
                        Result
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {ev.compare.files.map((f) => (
                      <tr key={f.path} className="border-t border-line">
                        <th scope="row" className="mono break-all px-3 py-2 font-normal">
                          {f.path}
                        </th>
                        <td className="px-3 py-2">{f.verdict === 'MATCH' ? 'Matches' : f.verdict.replace(/_/g, ' ').toLowerCase()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : null}
            <p className="flex items-start gap-2 text-sm text-muted">
              <ShieldAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
              <span>
                Anyone can create a link naming any approver. Fallback checks the signature and the chain, but a forged link from a convincing source cannot be told apart by this page. Get your link
                from the publisher’s own announcement.
              </span>
            </p>
          </div>
        </Disclosure>
      ) : null}
    </div>
  );
}
