export interface SceneMeta {
  id: string;
  kicker: string;
  title: string;
  subtitle: string;
}

export const TITLE_MS = 2500;
export const END_MS = 4500;
export const PAD_MS = 700;

// One entry per step recorded by demo/capture/journey.capture.ts, in order.
export const SCENES: SceneMeta[] = [
  {
    id: '01-signin',
    kicker: 'Step 1 · Sign in',
    title: 'The operator signs in with their own wallet',
    subtitle: 'Fallback never holds a key. The wallet signs; the app checks the signature.',
  },
  {
    id: '02-upload',
    kicker: 'Step 2 · Choose a build',
    title: 'A static ZIP is checked before anything is published',
    subtitle: 'Paths that escape the root, environment files and secret-looking code are rejected. Every kept file is hashed.',
  },
  {
    id: '03-inventory',
    kicker: 'Step 2 · Build checked',
    title: 'Five files accepted, with the manifest digest',
    subtitle: 'A deterministic SHA-256 over the file list identifies this exact release, not a version number you typed.',
  },
  {
    id: '04-circuit',
    kicker: 'Step 3 · Destination',
    title: 'The circuit is checked against live chain fees',
    subtitle: 'Two independent read paths. Nothing is hard-coded, and nothing is spent yet.',
  },
  {
    id: '05-setup',
    kicker: 'Step 3 · Setup',
    title: 'The wallet opens and activates the container',
    subtitle: 'Each transaction is listed as it is sent, then again when the chain mines it.',
  },
  {
    id: '06-publish',
    kicker: 'Step 3 · Publish',
    title: 'Files and manifest are written to X Layer',
    subtitle: 'Independent verification unlocks only after the server observes confirmed chain state.',
  },
  {
    id: '07-verify',
    kicker: 'Step 4 · Verify independently',
    title: 'A fresh read at a pinned block, hashes recomputed',
    subtitle: 'The upload buffer is never used. Two independent nodes have to agree.',
  },
  {
    id: '08-approve',
    kicker: 'Step 5 · Approve',
    title: 'Only a complete match can be approved',
    subtitle: 'The wallet signs a statement bound to this release, this container and this chain.',
  },
  {
    id: '09-share',
    kicker: 'Step 6 · Share',
    title: 'A recovery link on a separate origin',
    subtitle: 'Distribute it before an incident. It carries the release identity and the signature.',
  },
  {
    id: '10-visitor',
    kicker: 'Visitor · No wallet',
    title: "The link is checked in the visitor's own browser",
    subtitle: 'Files are read back from X Layer, hashes compared, and the copy opened in a sandbox with the network closed.',
  },
  {
    id: '11-evidence',
    kicker: 'Evidence',
    title: 'Supplied, computed and observed facts are kept apart',
    subtitle: 'Download the record and re-check the same release independently.',
  },
];
