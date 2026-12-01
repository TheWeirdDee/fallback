import Link from 'next/link';
import { ArrowRight, FilePlus2, History } from 'lucide-react';
import { Button, Card, CardBody, CardHeader, PageHeader, StatusBadge } from '@fallback/ui';
import { currentRelease, listReleases, projectName, type ReleaseRow } from '@/lib/service';
import { requireOperatorPage } from '@/lib/server-session';
import { fmtTime, STATE_LABEL } from '@/lib/labels';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Releases' };

/** The single most useful next action for the newest release that is not finished. */
function nextAction(r: ReleaseRow | undefined): { label: string; href: string; why: string } {
  if (!r) return { label: 'Create your first recovery release', href: '/app/releases/new', why: 'Upload a static build, publish it, check it independently, then approve it.' };
  const s = r.state;
  const href = `/app/releases/${r.id}`;
  if (s === 'APPROVED_CURRENT' || s === 'SUPERSEDED' || s === 'VALIDATION_FAILED')
    return { label: 'Create a new release', href: '/app/releases/new', why: 'A new approved release will supersede the current one. The old one stays in history.' };
  const map: Partial<Record<typeof s, string>> = {
    VALIDATED: 'Choose the container and publish.',
    AWAITING_PUBLICATION: 'Review and send the publication transactions.',
    PUBLISHING: 'Finish publishing.',
    PUBLICATION_FAILED: 'Retry the failed transaction.',
    PUBLISHED_UNVERIFIED: 'Run independent verification.',
    VERIFICATION_FAILED: 'Review the mismatch and re-verify.',
    VERIFICATION_INCONCLUSIVE: 'Retry verification.',
    VERIFIED_READY: 'Approve the verified release.',
    APPROVAL_REJECTED: 'Re-verify to continue.',
  };
  return { label: 'Continue this release', href, why: map[s] ?? 'Continue where you left off.' };
}

export default async function WorkspacePage() {
  await requireOperatorPage();
  const releases = listReleases();
  const cur = currentRelease();
  const pending = releases.find((r) => !['APPROVED_CURRENT', 'SUPERSEDED', 'VALIDATION_FAILED'].includes(r.state));
  const next = nextAction(pending ?? cur);
  const name = projectName();

  if (releases.length === 0) {
    return (
      <div className="space-y-8">
        <PageHeader
          title="Create your first recovery release"
          description="Fallback keeps a separately retrievable copy of the static website release your team approves, so people have somewhere to go if your normal site is down or serves different files."
        />
        <Card>
          <CardBody className="grid gap-6 md:grid-cols-[1fr_auto] md:items-center">
            <ol className="max-w-prose list-decimal space-y-2 pl-5 text-base">
              <li>Choose a static build (HTML, CSS, JavaScript, images, fonts).</li>
              <li>Fallback checks it and publishes it through TapeOut on X Layer, using your wallet.</li>
              <li>It then reads the files back independently and compares every hash.</li>
              <li>You approve the verified release and share one recovery link in advance.</li>
            </ol>
            <Button asChild size="lg">
              <Link href="/app/releases/new">
                <FilePlus2 aria-hidden className="size-5" />
                Create recovery release
              </Link>
            </Button>
          </CardBody>
        </Card>
        <Card as="div">
          <CardBody className="text-sm text-muted">
            <p className="max-w-prose">
              <strong className="font-semibold text-ink">What this covers.</strong> Static files only. Features that need your backend, APIs, accounts or databases are not restored. See{' '}
              <Link href="/how-it-works">how recovery works and its limits</Link> before you start.
            </p>
          </CardBody>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow={name ?? undefined}
        title="Releases"
        description="Publication, independent verification and approval are separate steps. Only an approved release gets a recovery link."
        actions={
          <Button asChild>
            <Link href={next.href}>
              {next.label}
              <ArrowRight aria-hidden className="size-4" />
            </Link>
          </Button>
        }
      />
      <p className="-mt-4 text-sm text-muted">Next: {next.why}</p>

      {cur ? (
        <Card aria-labelledby="current-h">
          <CardHeader
            id="current-h"
            title="Current recovery release"
            description="The release your recovery link points at."
            actions={
              <StatusBadge tone="success" icon="check-circle">
                Approved (current)
              </StatusBadge>
            }
          />
          <CardBody className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-lg font-semibold">
                Version <span className="mono">{cur.version}</span>
              </p>
              <p className="text-sm text-muted">
                Approved {fmtTime(cur.approved_at)} · <span className="mono">{cur.name}</span>
              </p>
            </div>
            <Button asChild variant="secondary">
              <Link href={`/app/releases/${cur.id}`}>Open release</Link>
            </Button>
          </CardBody>
        </Card>
      ) : null}

      <Card aria-labelledby="history-h">
        <CardHeader
          id="history-h"
          title="Release history"
          description="Superseded releases remain here. Approvals and events are never rewritten."
          actions={<History aria-hidden className="size-5 text-muted" />}
        />
        <div tabIndex={0} role="region" aria-label="Release history table (scrollable)" className="relative overflow-x-auto">
          <table className="w-full min-w-[20rem] sm:min-w-[34rem] text-left text-sm">
            <caption className="sr-only">All releases, newest first</caption>
            <thead className="border-b border-line text-muted">
              <tr>
                <th scope="col" className="px-5 py-3 font-medium">
                  Version
                </th>
                <th scope="col" className="px-5 py-3 font-medium">
                  Status
                </th>
                <th scope="col" className="hidden px-5 py-3 font-medium sm:table-cell">
                  Created
                </th>
                <th scope="col" className="px-5 py-3 font-medium">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {releases.map((r) => {
                const l = STATE_LABEL[r.state];
                return (
                  <tr key={r.id} className="border-b border-line last:border-0">
                    <th scope="row" className="px-5 py-3 font-medium">
                      <span className="mono">{r.version}</span>
                      {r.environment === 'fork' ? (
                        <span className="ml-2 whitespace-nowrap rounded border border-warning-line bg-warning-bg px-1.5 py-px text-[0.6875rem] font-medium uppercase text-warning">Fork test</span>
                      ) : null}
                    </th>
                    <td className="px-5 py-3">
                      <StatusBadge tone={l.tone} icon={l.icon}>
                        {l.label}
                      </StatusBadge>
                    </td>
                    <td className="hidden px-5 py-3 tnum text-muted sm:table-cell">{fmtTime(r.created_at)}</td>
                    <td className="px-5 py-3 text-right">
                      <Link href={`/app/releases/${r.id}`} className="inline-flex min-h-11 items-center font-medium">
                        Open<span className="sr-only"> release {r.version}</span>
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
