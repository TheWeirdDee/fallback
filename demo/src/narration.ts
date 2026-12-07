export interface Segment {
  id: string;
  durMs: number;
  kicker: string;
  title: string;
  subtitle: string;
  image?: string;
}

export const TITLE_MS = 2200;
export const END_MS = 3200;
export const PAD_MS = 1100;

export const SEGMENTS: Segment[] = [
  { id: '01-hook', durMs: 7760, kicker: 'The problem', title: 'When a website goes down,', subtitle: 'its backups usually go down with it.' },
  { id: '02-what', durMs: 8400, kicker: 'Fallback', title: 'A second way in.', subtitle: 'A copy of the release you approved, stored on X Layer.', image: 'homepage.png' },
  { id: '03-validate', durMs: 8560, kicker: 'Publish', title: 'One static build.', subtitle: 'Every file checked. A deterministic SHA-256 manifest.', image: 'dashboard-release.png' },
  { id: '04-publish', durMs: 6720, kicker: 'Publish', title: 'Your wallet publishes.', subtitle: 'To a TapeOut container on X Layer. Fallback never holds a key.', image: 'dashboard-release.png' },
  { id: '05-verify', durMs: 8880, kicker: 'Verify independently', title: 'Read back independently.', subtitle: 'Two nodes. One pinned block. Every hash recomputed.', image: 'recovery-mainnet.png' },
  { id: '06-approve', durMs: 6720, kicker: 'Approve', title: 'Only an exact match is approved.', subtitle: 'Signed by your wallet, bound to this exact release.', image: 'dashboard-release.png' },
  { id: '07-share', durMs: 7280, kicker: 'Share', title: 'A recovery link, shared in advance.', subtitle: 'It carries the release identity and your signature.', image: 'recovery-mainnet.png' },
  { id: '08-visitor', durMs: 8640, kicker: 'At the moment it matters', title: 'A visitor opens the link.', subtitle: 'No wallet. No account. Their browser checks every file.', image: 'recovery-match.png' },
  { id: '09-match', durMs: 5040, kicker: 'The result', title: 'Only a complete match opens the copy.', subtitle: 'In a sandbox with the network closed.', image: 'recovery-match.png' },
  { id: '10-model', durMs: 9440, kicker: 'The business model', title: 'Self-hosting is free.', subtitle: 'Teams pay for what recurs. You pay only X Layer fees.', image: 'homepage.png' },
];
