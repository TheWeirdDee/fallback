// Release lifecycle (PRD §6). All transitions are decided here (pure) and enforced server-side with
// compare-and-swap on `version`. The UI never decides a state.

export type ReleaseState =
  | 'DRAFT'
  | 'VALIDATING'
  | 'VALIDATED'
  | 'AWAITING_PUBLICATION'
  | 'PUBLISHING'
  | 'PUBLISHED_UNVERIFIED'
  | 'VERIFYING'
  | 'VERIFIED_READY'
  | 'APPROVED_CURRENT'
  | 'SUPERSEDED'
  | 'VALIDATION_FAILED'
  | 'PUBLICATION_FAILED'
  | 'VERIFICATION_FAILED'
  | 'VERIFICATION_INCONCLUSIVE'
  | 'APPROVAL_REJECTED'
  | 'SUPERSESSION_FAILED';

export type ReleaseEvent =
  | 'START_VALIDATION'
  | 'VALIDATION_PASSED'
  | 'VALIDATION_FAILED'
  | 'PREPARE_PUBLICATION'
  | 'PUBLISH_SUBMITTED'
  | 'PUBLISH_CONFIRMED'
  | 'PUBLISH_FAILED'
  | 'RETRY_PUBLICATION'
  | 'VERIFY_STARTED'
  | 'VERIFY_MATCH'
  | 'VERIFY_DIFFERENT'
  | 'VERIFY_PARTIAL'
  | 'VERIFY_INCONCLUSIVE'
  | 'APPROVE'
  | 'REJECT_APPROVAL'
  | 'SUPERSEDE'
  | 'SUPERSEDE_FAILED'
  | 'RETRY_SUPERSESSION';

const T: Readonly<Record<ReleaseState, Partial<Record<ReleaseEvent, ReleaseState>>>> = {
  DRAFT: { START_VALIDATION: 'VALIDATING' },
  VALIDATING: { VALIDATION_PASSED: 'VALIDATED', VALIDATION_FAILED: 'VALIDATION_FAILED' },
  VALIDATED: { PREPARE_PUBLICATION: 'AWAITING_PUBLICATION' },
  AWAITING_PUBLICATION: { PUBLISH_SUBMITTED: 'PUBLISHING' },
  PUBLISHING: { PUBLISH_CONFIRMED: 'PUBLISHED_UNVERIFIED', PUBLISH_FAILED: 'PUBLICATION_FAILED' },
  PUBLICATION_FAILED: { RETRY_PUBLICATION: 'AWAITING_PUBLICATION' },
  PUBLISHED_UNVERIFIED: { VERIFY_STARTED: 'VERIFYING' },
  VERIFYING: { VERIFY_MATCH: 'VERIFIED_READY', VERIFY_DIFFERENT: 'VERIFICATION_FAILED', VERIFY_PARTIAL: 'VERIFICATION_FAILED', VERIFY_INCONCLUSIVE: 'VERIFICATION_INCONCLUSIVE' },
  VERIFICATION_FAILED: { VERIFY_STARTED: 'VERIFYING' },
  VERIFICATION_INCONCLUSIVE: { VERIFY_STARTED: 'VERIFYING' },
  VERIFIED_READY: { APPROVE: 'APPROVED_CURRENT', REJECT_APPROVAL: 'APPROVAL_REJECTED', VERIFY_STARTED: 'VERIFYING' },
  APPROVAL_REJECTED: { VERIFY_STARTED: 'VERIFYING' },
  APPROVED_CURRENT: { SUPERSEDE: 'SUPERSEDED', SUPERSEDE_FAILED: 'SUPERSESSION_FAILED' },
  SUPERSESSION_FAILED: { RETRY_SUPERSESSION: 'APPROVED_CURRENT', SUPERSEDE: 'SUPERSEDED' },
  SUPERSEDED: {},
  VALIDATION_FAILED: {},
};

export class TransitionError extends Error {
  readonly code: 'ILLEGAL_TRANSITION' | 'GUARD_FAILED' | 'STALE_VERSION';
  constructor(code: 'ILLEGAL_TRANSITION' | 'GUARD_FAILED' | 'STALE_VERSION', message: string) {
    super(message);
    this.name = 'TransitionError';
    this.code = code;
  }
}

export function nextState(state: ReleaseState, event: ReleaseEvent): ReleaseState {
  const to = T[state][event];
  if (!to) throw new TransitionError('ILLEGAL_TRANSITION', `Cannot apply ${event} while release is ${state}.`);
  return to;
}
export const allowedEvents = (state: ReleaseState): ReleaseEvent[] => Object.keys(T[state]) as ReleaseEvent[];
export const isTerminal = (s: ReleaseState) => s === 'SUPERSEDED' || s === 'VALIDATION_FAILED';

/** Verification facts the approval guard needs (latest independent run for this exact release). */
export interface VerificationFacts {
  verdict: 'MATCH' | 'DIFFERENT' | 'PARTIAL' | 'UNREACHABLE' | 'INCONCLUSIVE';
  /** identity the run actually checked */
  checkedManifestDigest: string;
  checkedContainer: string;
  checkedChainId: number;
  checkedRegistry: string;
  completedAt: number; // epoch ms
  /** quorum read performed independently of the upload buffer */
  independent: boolean;
  environment: 'mainnet' | 'fork';
}
export interface ReleaseFacts {
  state: ReleaseState;
  manifestDigest: string;
  container: string;
  chainId: number;
  registry: string;
  environment: 'mainnet' | 'fork';
}

export const MAX_VERIFICATION_AGE_MS = 30 * 60 * 1000;

/** Approval guard (PRD §6 rules 1, 3, 4). Returns reasons; empty array = allowed. */
export function approvalBlockers(release: ReleaseFacts, v: VerificationFacts | null, now: number): string[] {
  const out: string[] = [];
  if (release.state !== 'VERIFIED_READY') out.push(`Release is ${release.state}; it must be VERIFIED_READY.`);
  if (!v) {
    out.push('No independent verification run exists.');
    return out;
  }
  if (v.verdict !== 'MATCH') out.push(`Latest verification result is ${v.verdict}, not MATCH.`);
  if (!v.independent) out.push('The verification run was not independent of the upload buffer.');
  if (v.checkedManifestDigest !== release.manifestDigest) out.push('Verification checked a different manifest digest.');
  if (v.checkedContainer.toLowerCase() !== release.container.toLowerCase()) out.push('Verification checked a different container.');
  if (v.checkedRegistry.toLowerCase() !== release.registry.toLowerCase()) out.push('Verification checked a different registry.');
  if (v.checkedChainId !== release.chainId) out.push('Verification checked a different chain.');
  if (v.environment !== release.environment) out.push('Verification environment differs from the release environment.');
  if (now - v.completedAt > MAX_VERIFICATION_AGE_MS) out.push('Verification is older than 30 minutes; re-verify before approving.');
  return out;
}

export type ObservationState = 'UNKNOWN' | 'CHECKING' | 'MATCH' | 'DIFFERENT' | 'UNREACHABLE' | 'INCONCLUSIVE';
