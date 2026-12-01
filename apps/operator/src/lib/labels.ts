import type { ReleaseState } from '@fallback/core';
import type { IconKey, Tone } from '@fallback/ui';

/** Operator-facing release lifecycle labels. Distinguishes draft, published, verified, approved, superseded, failed. */
export const STATE_LABEL: Record<ReleaseState, { label: string; tone: Tone; icon: IconKey; help: string }> = {
  DRAFT: { label: 'Draft', tone: 'neutral', icon: 'info', help: 'Created, not yet checked.' },
  VALIDATING: { label: 'Checking build', tone: 'info', icon: 'loader', help: 'The build is being validated.' },
  VALIDATED: { label: 'Build checked', tone: 'info', icon: 'check-circle', help: 'The build passed validation. Nothing is published yet.' },
  AWAITING_PUBLICATION: { label: 'Ready to publish', tone: 'info', icon: 'info', help: 'Container chosen. No transaction has been sent.' },
  PUBLISHING: { label: 'Publishing', tone: 'info', icon: 'loader', help: 'Transactions are being sent or confirmed. Not published until confirmed on chain.' },
  PUBLISHED_UNVERIFIED: { label: 'Published, not verified', tone: 'warning', icon: 'alert-triangle', help: 'Transactions are confirmed. The files have not been independently checked yet.' },
  VERIFYING: { label: 'Verifying', tone: 'info', icon: 'loader', help: 'Reading the files back from the chain.' },
  VERIFIED_READY: { label: 'Verified, awaiting approval', tone: 'success', icon: 'check-circle', help: 'Files match the manifest. Not approved yet.' },
  APPROVED_CURRENT: { label: 'Approved (current)', tone: 'success', icon: 'check-circle', help: 'Approved by the configured operator. This is the current recovery release.' },
  SUPERSEDED: { label: 'Superseded', tone: 'neutral', icon: 'archive', help: 'A newer release was approved. This one stays in history.' },
  VALIDATION_FAILED: { label: 'Build rejected', tone: 'danger', icon: 'x-circle', help: 'The build failed validation. Nothing was published.' },
  PUBLICATION_FAILED: { label: 'Publication failed', tone: 'danger', icon: 'x-circle', help: 'A transaction failed or was reorganised away. You can retry.' },
  VERIFICATION_FAILED: { label: 'Verification failed', tone: 'danger', icon: 'x-circle', help: 'Files on chain differ from the manifest or are incomplete.' },
  VERIFICATION_INCONCLUSIVE: { label: 'Cannot confirm', tone: 'warning', icon: 'help-circle', help: 'The chain could not be read reliably. Nothing is shown as verified.' },
  APPROVAL_REJECTED: { label: 'Approval declined', tone: 'warning', icon: 'alert-triangle', help: 'You declined to approve. You can re-verify.' },
  SUPERSESSION_FAILED: { label: 'Supersession failed', tone: 'warning', icon: 'alert-triangle', help: 'The previous release could not be superseded. Retry.' },
};

export const fmtTime = (ms: number | null | undefined): string =>
  ms
    ? new Date(ms)
        .toISOString()
        .replace('T', ' ')
        .replace(/\.\d+Z$/, ' UTC')
    : '—';
export const fmtBytes = (n: number): string => (n < 1024 ? `${n} B` : n < 1024 * 1024 ? `${(n / 1024).toFixed(1)} KB` : `${(n / 1048576).toFixed(2)} MB`);
