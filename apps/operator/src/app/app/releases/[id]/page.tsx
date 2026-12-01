import Link from 'next/link';
import { notFound } from 'next/navigation';
import { FileText } from 'lucide-react';
import { Button, Callout, EnvironmentBanner, PageHeader, StatusBadge, Stepper, Card, CardBody, CardHeader } from '@fallback/ui';
import type { VerificationEvidence } from '@fallback/chain';
import { appConfig } from '@/lib/config';
import { approvalBlockersFor, filesOf, getRelease, latestRun, recoveryUrlFor, ServiceError, txsOf } from '@/lib/service';
import { requireOperatorPage } from '@/lib/server-session';
import { STATE_LABEL } from '@/lib/labels';
import { stepsFor } from '@/lib/steps';
import { BuildInventory, type ValidationView } from '@/components/BuildInventory';
import { PublishPanel } from '@/components/PublishPanel';
import { VerifyPanel } from '@/components/VerifyPanel';
import { ApprovePanel } from '@/components/ApprovePanel';
import { SharePanel } from '@/components/SharePanel';
import { VerificationResult } from '@/components/VerificationResult';
import { projectName } from '@/lib/service';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Release' };

export default async function ReleasePage({ params }: { params: Promise<{ id: string }> }) {
  const operator = await requireOperatorPage();
  const { id } = await params;
  let rel;
  try {
    rel = getRelease(id);
  } catch (e) {
    if (e instanceof ServiceError && e.status === 404) notFound();
    throw e;
  }
  const cfg = appConfig();
  const validation = JSON.parse(rel.validation_json) as ValidationView;
  const run = latestRun(id);
  const evidence = run?.evidence_json ? (JSON.parse(run.evidence_json) as VerificationEvidence) : null;
  const s = rel.state;
  const label = STATE_LABEL[s];
  const txs = txsOf(id);
  const blockers = s === 'VERIFIED_READY' || s === 'APPROVAL_REJECTED' ? approvalBlockersFor(id) : [];
  const showPublish = ['VALIDATED', 'AWAITING_PUBLICATION', 'PUBLISHING', 'PUBLICATION_FAILED'].includes(s);
  const showVerify = ['PUBLISHED_UNVERIFIED', 'VERIFYING', 'VERIFICATION_FAILED', 'VERIFICATION_INCONCLUSIVE'].includes(s);
  const showApprove = ['VERIFIED_READY', 'APPROVAL_REJECTED'].includes(s);
  const showShare = s === 'APPROVED_CURRENT' || s === 'SUPERSEDED';
  const recoveryUrl = showShare ? recoveryUrlFor(id) : null;
  const supersededBy = rel.superseded_by ? getRelease(rel.superseded_by) : null;
  void filesOf;
  void txs;

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow={
          <Link href="/app" className="text-sm">
            ← All releases
          </Link>
        }
        title={
          <>
            Release <span className="mono">{rel.version}</span>
          </>
        }
        description={label.help}
        actions={
          <div className="flex flex-wrap items-center gap-3">
            <StatusBadge tone={label.tone} icon={label.icon}>
              {label.label}
            </StatusBadge>
            <Button asChild variant="secondary" size="sm">
              <Link href={`/app/releases/${id}/evidence`}>
                <FileText aria-hidden className="size-4" />
                Evidence
              </Link>
            </Button>
          </div>
        }
      />
      <EnvironmentBanner environment={rel.environment} label="This release lives in the fork test environment" />
      {s === 'SUPERSEDED' && supersededBy ? (
        <Callout tone="warning" icon="archive" title="Superseded">
          Replaced by version <span className="mono">{supersededBy.version}</span>. This record stays in history; its recovery link, if it still matches, is shown to visitors as an old release.
        </Callout>
      ) : null}
      <Stepper steps={stepsFor(s)} />

      {s === 'VALIDATION_FAILED' ? (
        <Callout tone="danger" role="alert" title="This build was rejected, so nothing was published">
          <p>
            Fix the problems listed in the inventory below, rebuild, and <Link href="/app/releases/new">select the build again</Link>. Rejected builds are kept here only as a record.
          </p>
        </Callout>
      ) : null}

      {showPublish ? <PublishPanel releaseId={id} state={s} defaultCircuit={rel.name} operator={operator} environment={cfg.chain.environment} /> : null}
      {showVerify ? <VerifyPanel releaseId={id} state={s} hasRun={!!run} /> : null}
      {evidence && (showVerify || showApprove || showShare || s === 'VERIFICATION_FAILED') ? (
        <VerificationResult evidence={evidence} superseded={s === 'SUPERSEDED'} checkedAtMs={run?.completed_at ?? undefined} />
      ) : null}
      {showApprove ? (
        <ApprovePanel releaseId={id} version={rel.version} name={rel.name ?? ''} enabled={blockers.length === 0} blockers={blockers} operator={operator} rejected={s === 'APPROVAL_REJECTED'} />
      ) : null}
      {showShare && recoveryUrl ? (
        <SharePanel url={recoveryUrl} publisher={projectName() ?? 'The publisher'} version={rel.version} superseded={s === 'SUPERSEDED'} environment={rel.environment} />
      ) : null}
      {s === 'PUBLISHED_UNVERIFIED' ? (
        <Callout tone="warning" title="Published, but not yet verified">
          Transactions are confirmed, but nobody has read the files back. Approval stays locked until independent verification succeeds.
        </Callout>
      ) : null}

      <BuildInventory v={validation} manifestDigest={rel.manifest_digest} releaseId={rel.release_id} version={rel.version} commit={rel.source_commit} />
      {s === 'VALIDATION_FAILED' ? (
        <Card as="div">
          <CardHeader title="Next step" level={3} />
          <CardBody>
            <Button asChild>
              <Link href="/app/releases/new">Select a corrected build</Link>
            </Button>
          </CardBody>
        </Card>
      ) : null}
    </div>
  );
}
