// Single source of truth for status wording (PRD 5.7). UI code renders these; it never invents status text.
// Banned unqualified words are enforced by packages/core/test/release.test.ts across every string produced here and in the apps.
import type { Verdict } from './compare.ts';

export type OverallResult = Verdict | 'UNREACHABLE' | 'INCONCLUSIVE';

export type Reason =
  | 'RPC_DISAGREEMENT'
  | 'RPC_UNAVAILABLE'
  | 'WRONG_CHAIN'
  | 'IMPLEMENTATION_CHANGED'
  | 'IDENTITY_MISMATCH'
  | 'NOT_ACTIVATED'
  | 'NOT_OPENED'
  | 'MANIFEST_UNREADABLE'
  | 'MANIFEST_DIGEST_MISMATCH'
  | 'STALE_PIN'
  | 'APPROVAL_INVALID'
  | 'PUBLISHER_NOT_RECOGNIZED'
  | 'LINK_INVALID'
  | 'ENVIRONMENT_MISMATCH'
  | 'UNKNOWN';

export type Tone = 'success' | 'warning' | 'danger' | 'info' | 'neutral';
export type IconKey = 'check-circle' | 'alert-triangle' | 'x-circle' | 'help-circle' | 'loader' | 'wifi-off' | 'shield-question' | 'archive' | 'link-off' | 'flask';

export interface StatusView {
  key: string;
  /** exact short label from PRD 5.7 where one exists */
  label: string;
  tone: Tone;
  icon: IconKey;
  headline: string;
  explanation: string;
  nextSteps: string[];
  /** true only when the visitor may be offered the recovery copy */
  openable: boolean;
}

const BY_REASON: Partial<Record<Reason, Omit<StatusView, 'key' | 'openable'>>> = {
  RPC_DISAGREEMENT: {
    label: 'Cannot independently confirm',
    tone: 'warning',
    icon: 'help-circle',
    headline: 'The chain nodes gave different answers',
    explanation: 'At least two independent nodes must return exactly the same data. They did not, so no result is shown and no majority vote is taken.',
    nextSteps: ['Retry in a minute.', 'Ask the publisher for another node address you can use.'],
  },
  RPC_UNAVAILABLE: {
    label: 'Verification unavailable',
    tone: 'warning',
    icon: 'wifi-off',
    headline: 'Not enough chain nodes responded',
    explanation: 'Independent verification needs at least two nodes from different operators. Until they respond, this release is not confirmed.',
    nextSteps: ['Check your connection and retry.', 'If it keeps failing, contact the publisher through a channel you already trust.'],
  },
  WRONG_CHAIN: {
    label: 'Verification unavailable',
    tone: 'danger',
    icon: 'x-circle',
    headline: 'A node reported the wrong chain',
    explanation: 'A node answered for a different chain ID than the release expects. Reads from it are rejected.',
    nextSteps: ['Retry later.', 'Do not rely on this release until verification succeeds.'],
  },
  IMPLEMENTATION_CHANGED: {
    label: 'Verification unavailable',
    tone: 'danger',
    icon: 'shield-question',
    headline: 'The TapeOut contract implementation is not recognised',
    explanation: 'The registry contract now runs code that this version of Fallback has not pinned. Reading is refused (fail-closed) until Fallback is updated and the new code is reviewed.',
    nextSteps: ['Do not rely on this copy.', 'Contact the publisher through a channel you already use.'],
  },
  IDENTITY_MISMATCH: {
    label: 'Publisher identity not recognized',
    tone: 'danger',
    icon: 'shield-question',
    headline: 'The site on chain is not the one this link names',
    explanation: 'The container, circuit or chain found on chain does not match the identity written in the link.',
    nextSteps: ['Do not open this copy.', 'Ask the publisher for a new link.'],
  },
  NOT_ACTIVATED: {
    label: 'Verification unavailable',
    tone: 'warning',
    icon: 'help-circle',
    headline: 'The on-chain name is not activated',
    explanation: 'TapeOut only serves sites whose activation payment is current. This release cannot be shown until the publisher renews it.',
    nextSteps: ['Contact the publisher.'],
  },
  NOT_OPENED: {
    label: 'Verification unavailable',
    tone: 'warning',
    icon: 'help-circle',
    headline: 'The container is not opened',
    explanation: 'The circuit behind this link has no opened container, so no site can exist there yet.',
    nextSteps: ['Contact the publisher.'],
  },
  MANIFEST_UNREADABLE: {
    label: 'Cannot independently confirm',
    tone: 'warning',
    icon: 'help-circle',
    headline: 'The release manifest could not be read from chain',
    explanation: 'Without the on-chain manifest there is nothing to compare the files against.',
    nextSteps: ['Retry.', 'Contact the publisher.'],
  },
  MANIFEST_DIGEST_MISMATCH: {
    label: 'File mismatch',
    tone: 'danger',
    icon: 'x-circle',
    headline: 'The manifest on chain differs from the approved one',
    explanation: 'The manifest stored on chain does not hash to the digest the publisher approved. The files cannot be treated as the approved release.',
    nextSteps: ['Do not open this copy.', 'Contact the publisher through a channel you already use.'],
  },
  STALE_PIN: {
    label: 'Verification unavailable',
    tone: 'warning',
    icon: 'help-circle',
    headline: 'The nodes are too far behind the chain',
    explanation: 'The block the nodes can agree on is too old to rely on.',
    nextSteps: ['Retry in a minute.'],
  },
  APPROVAL_INVALID: {
    label: 'Publisher identity not recognized',
    tone: 'danger',
    icon: 'shield-question',
    headline: 'The approval signature is not valid for this link',
    explanation: 'The signature does not match the approver address and release details in the link.',
    nextSteps: ['Do not open this copy.', 'Ask the publisher for a new link.'],
  },
  PUBLISHER_NOT_RECOGNIZED: {
    label: 'Publisher identity not recognized',
    tone: 'danger',
    icon: 'shield-question',
    headline: 'The publisher is not recognised',
    explanation: 'This viewer does not know the approver in the link as a configured publisher.',
    nextSteps: ['Check that the link came from the publisher through a channel you trust.'],
  },
  LINK_INVALID: {
    label: 'Verification unavailable',
    tone: 'danger',
    icon: 'link-off',
    headline: 'This is not a valid recovery link',
    explanation: 'The link data is missing, damaged or not a Fallback recovery link.',
    nextSteps: ['Ask the publisher for the link again.'],
  },
  ENVIRONMENT_MISMATCH: {
    label: 'Verification unavailable',
    tone: 'warning',
    icon: 'flask',
    headline: 'This link is for a different environment',
    explanation: 'The link names a test (fork) or mainnet environment that this viewer is not configured for.',
    nextSteps: ['Open the link on the matching viewer.'],
  },
};

export function statusFor(result: OverallResult, reasons: Reason[] = [], opts: { superseded?: boolean; environment?: 'mainnet' | 'fork' } = {}): StatusView {
  const base = (v: Omit<StatusView, 'key' | 'openable'>, openable: boolean, key: string): StatusView => ({ ...v, key, openable });
  if (result === 'MATCH') {
    const v = base(
      {
        label: 'Files match the recorded manifest',
        tone: 'success',
        icon: 'check-circle',
        headline: opts.superseded ? 'Old release: files match what was approved at the time' : 'Files match the recorded manifest',
        explanation:
          'The files read from the chain have the same SHA-256 hashes and sizes as the manifest the publisher approved. This does not mean the code is free of bugs or malicious logic, and it does not mean this is the latest release.',
        nextSteps: ['Open the recovery copy.'],
      },
      true,
      opts.superseded ? 'match-superseded' : 'match',
    );
    if (opts.superseded) {
      v.tone = 'warning';
      v.icon = 'archive';
      v.label = 'Old release';
      v.nextSteps = ['Ask the publisher whether a newer release exists before relying on this one.'];
    }
    return v;
  }
  if (result === 'DIFFERENT') {
    return base(
      {
        label: 'File mismatch',
        tone: 'danger',
        icon: 'x-circle',
        headline: 'Files on chain differ from the approved release',
        explanation: 'At least one file has different bytes, a different size, or is not part of the approved manifest. The copy is not opened.',
        nextSteps: ['Do not use this copy.', 'Contact the publisher through a channel you trust.'],
      },
      false,
      'different',
    );
  }
  if (result === 'PARTIAL') {
    return base(
      {
        label: 'Cannot independently confirm',
        tone: 'warning',
        icon: 'alert-triangle',
        headline: 'Only some files could be confirmed',
        explanation: 'Some approved files are missing from the chain, incomplete, or could not be read. A partial copy is not opened.',
        nextSteps: ['Retry.', 'If it persists, contact the publisher; the upload may be unfinished.'],
      },
      false,
      'partial',
    );
  }
  const primary = reasons.find((r) => BY_REASON[r]);
  if (primary) return base(BY_REASON[primary]!, false, primary.toLowerCase());
  if (result === 'UNREACHABLE') return base(BY_REASON.RPC_UNAVAILABLE!, false, 'unreachable');
  return base(
    {
      label: 'Cannot independently confirm',
      tone: 'warning',
      icon: 'help-circle',
      headline: 'This release could not be confirmed',
      explanation: 'The check did not finish with a clear result. Nothing is shown as verified.',
      nextSteps: ['Retry.'],
    },
    false,
    'inconclusive',
  );
}

export const CHECKING_STATUS: StatusView = {
  key: 'checking',
  label: 'Checking',
  tone: 'info',
  icon: 'loader',
  headline: 'Checking the release against the chain',
  explanation: 'Reading files from independent chain nodes and comparing their hashes. Nothing is confirmed yet.',
  nextSteps: [],
  openable: false,
};

/** Limitations shown with every successful result (PRD 1.3 item 4, 3.5). */
export const LIMITATIONS: readonly string[] = Object.freeze([
  'This is a static copy of the website’s files. Features that need the original backend, APIs, accounts or databases will not work.',
  'Matching files prove the bytes equal the approved release. They do not prove the release itself is free of bugs or malicious code.',
  'The copy may be an older release than the publisher’s current one.',
  'No wallet is connected or injected in this view.',
]);

/** Words that must never appear unqualified in product copy (PRD 5.7). */
export const BANNED_COPY: readonly RegExp[] = Object.freeze([
  /\bsafe to sign\b/i,
  /\bsafe\b/i,
  /\bsecure\b/i,
  /\bunaffected\b/i,
  /\btrusted\b/i,
  /\bguaranteed? recovery\b/i,
  /\bhack-?proof\b/i,
  /\bimmutable forever\b/i,
  /\bunhackable\b/i,
]);
