import type { ReleaseState } from '@fallback/core';
import type { StepDef } from '@fallback/ui';

const KEYS = ['select', 'validate', 'publish', 'verify', 'approve', 'share'] as const;
const LABELS = ['Select build', 'Validate', 'Publish', 'Independently verify', 'Approve', 'Share'];

/** Maps a release state to the six-step journey (PRD 10.1.B). Failure states mark their step "blocked", never "complete". */
export function stepsFor(state: ReleaseState): StepDef[] {
  // index of the current step, and whether it is blocked
  const at: Record<ReleaseState, [number, boolean]> = {
    DRAFT: [1, false],
    VALIDATING: [1, false],
    VALIDATION_FAILED: [1, true],
    VALIDATED: [2, false],
    AWAITING_PUBLICATION: [2, false],
    PUBLISHING: [2, false],
    PUBLICATION_FAILED: [2, true],
    PUBLISHED_UNVERIFIED: [3, false],
    VERIFYING: [3, false],
    VERIFICATION_FAILED: [3, true],
    VERIFICATION_INCONCLUSIVE: [3, true],
    VERIFIED_READY: [4, false],
    APPROVAL_REJECTED: [4, true],
    APPROVED_CURRENT: [5, false],
    SUPERSESSION_FAILED: [5, true],
    SUPERSEDED: [6, false],
  };
  const [cur, blocked] = at[state];
  return KEYS.map((key, i) => ({ key, label: LABELS[i]!, state: i < cur ? 'complete' : i === cur ? (blocked ? 'blocked' : 'current') : 'upcoming' }));
}
