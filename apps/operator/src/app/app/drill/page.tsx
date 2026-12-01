import { PageHeader } from '@fallback/ui';
import { DrillPanel } from '@/components/DrillPanel';
import { eligibleReleases, lastDrill } from '@/lib/drill';
import { requireOperatorPage } from '@/lib/server-session';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Recovery drill' };

export default async function DrillPage() {
  await requireOperatorPage();
  const releases = eligibleReleases();
  const last = releases[0] ? lastDrill(releases[0].id) : null;
  return (
    <div className="mx-auto max-w-5xl space-y-8">
      <PageHeader
        eyebrow="Controlled test"
        title="Recovery drill"
        description="Rehearse the moment your ordinary site fails: compare what a test fixture serves with what the independent recovery check reads from the chain."
      />
      <DrillPanel releases={releases.map((r) => ({ id: r.id, version: r.version, state: r.state }))} last={last as never} />
    </div>
  );
}
