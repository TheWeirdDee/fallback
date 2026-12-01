import { Callout, Card, CardBody, PageHeader } from '@fallback/ui';
import { DEFAULT_LIMITS } from '@fallback/core';
import { NewReleaseForm } from '@/components/NewReleaseForm';
import { projectName } from '@/lib/service';
import { requireOperatorPage } from '@/lib/server-session';
import { fmtBytes } from '@/lib/labels';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'New release' };

export default async function NewReleasePage() {
  await requireOperatorPage();
  const L = DEFAULT_LIMITS;
  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <PageHeader eyebrow="Step 1 of 6" title="New recovery release" description="Select one static build. You will publish, verify and approve it in the next steps." />
      <Callout tone="info" title="What can be recovered">
        <p>
          Static files only: HTML, CSS, JavaScript, images and fonts. Anything that needs your backend, APIs, accounts or databases will be unavailable in the recovery copy, and visitors are told so.
        </p>
      </Callout>
      <Card as="div">
        <CardBody>
          <NewReleaseForm defaultPublisher={projectName() ?? ''} />
        </CardBody>
      </Card>
      <section aria-labelledby="limits-h" className="space-y-2 text-sm text-muted">
        <h2 id="limits-h" className="text-base font-semibold text-ink">
          Limits and rules
        </h2>
        <ul className="max-w-prose list-disc space-y-1 pl-5">
          <li>
            Up to <span className="tnum">{L.maxFiles}</span> files, <span className="tnum">{fmtBytes(L.maxFileBytes)}</span> per file, <span className="tnum">{fmtBytes(L.maxPublishedBytes)}</span> in
            total. Archives up to <span className="tnum">{fmtBytes(L.maxArchiveBytes)}</span>.
          </li>
          <li>
            An <span className="mono">index.html</span> must exist at the root. Empty files cannot be stored on chain.
          </li>
          <li>
            Rejected: absolute or <span className="mono">../</span> paths, symbolic links, encrypted entries, duplicate or case-colliding paths, server-side scripts, keys,{' '}
            <span className="mono">.env</span> files.
          </li>
          <li>The secret check catches common mistakes only. It does not guarantee a build contains no secrets: review before publishing. Public chain data cannot be deleted.</li>
        </ul>
      </section>
    </div>
  );
}
