'use client';
import * as React from 'react';
import { Check, Copy, ExternalLink } from 'lucide-react';
import { Button, Callout, Card, CardBody, CardHeader, CopyValue, Disclosure, copyText } from '@fallback/ui';

export function SharePanel({ url, publisher, version, superseded, environment }: { url: string; publisher: string; version: string; superseded: boolean; environment: 'mainnet' | 'fork' }) {
  const [copy, setCopy] = React.useState<'idle' | 'copied' | 'failed'>('idle');
  const note = [
    `Status update from ${publisher}`,
    '',
    `If our website is unavailable, or you are unsure the files it serves are the ones we released, you can open a separate static copy of release ${version}:`,
    url,
    '',
    'This page reads the files directly from the X Layer blockchain and checks them against the release we approved, then tells you exactly what it found. It is a static copy: features that need our servers, accounts or APIs will not work there. A matching result means the files are the ones we approved; it is not a statement that the code is free of bugs.',
    '',
    'Open this link only from this announcement. Do not use links from search results, replies or direct messages.',
  ].join('\n');
  async function copyNote() {
    // Announce success only when the browser confirms it; otherwise say so and point at the selectable text.
    const ok = await copyText(note);
    setCopy(ok ? 'copied' : 'failed');
    setTimeout(() => setCopy('idle'), ok ? 2000 : 8000);
  }
  return (
    <Card aria-labelledby="share-h">
      <CardHeader
        id="share-h"
        title="Share the recovery link"
        description="Distribute this link BEFORE an incident, through channels your users already trust. It cannot be discovered from your normal website during an outage."
      />
      <CardBody className="space-y-5">
        {superseded ? (
          <Callout tone="warning" title="This is an older release">
            A newer release has been approved, but this link cannot tell visitors that: it is self-contained, and the recovery page has no way to learn which release is current. Visitors are only told
            that a recovery copy may be older than the publisher’s current release. Share the newer release’s link, and replace this one wherever you published it.
          </Callout>
        ) : null}
        {environment === 'fork' ? (
          <Callout tone="warning" icon="flask" title="Fork test link">
            This link was created in the fork test environment. It works only against the local test chain and is not an X Layer mainnet release.
          </Callout>
        ) : null}
        <div>
          <h3 className="text-sm font-medium text-muted">Recovery link</h3>
          <p className="mt-1" data-testid="recovery-url">
            <CopyValue value={url} label="recovery link" />
          </p>
          <div className="mt-3 flex flex-wrap gap-3">
            <Button asChild variant="secondary">
              <a href={url} target="_blank" rel="noopener noreferrer">
                <ExternalLink aria-hidden className="size-4" />
                Open the recovery page<span className="sr-only"> (new tab)</span>
              </a>
            </Button>
          </div>
        </div>
        <Callout tone="info" title="How visitors trust it">
          <p>
            The link itself carries the release identity and your approval signature. The recovery page checks them against the chain in the visitor’s browser, with no wallet, no account and no
            dependency on this dashboard. Anyone who receives a forged link from a channel they trust cannot be protected by this page, so publish the real link somewhere permanent: your docs, your
            status page, a pinned announcement.
          </p>
        </Callout>
        <Disclosure summary="Copy-ready status note">
          <div className="space-y-3">
            <label htmlFor="status-note" className="text-sm font-medium">
              Status note text
            </label>
            <textarea id="status-note" readOnly value={note} rows={9} className="w-full rounded-md border border-control bg-surface p-3 text-sm" />
            <Button variant="secondary" onClick={copyNote}>
              {copy === 'copied' ? <Check aria-hidden className="size-4" /> : <Copy aria-hidden className="size-4" />}
              {copy === 'copied' ? 'Copied' : 'Copy note'}
            </Button>
            <span role="status" className={copy === 'failed' ? 'block text-sm text-danger' : 'sr-only'}>
              {copy === 'copied' ? 'Status note copied' : copy === 'failed' ? 'Your browser did not allow copying. Select the text above and copy it manually.' : ''}
            </span>
          </div>
        </Disclosure>
      </CardBody>
    </Card>
  );
}
