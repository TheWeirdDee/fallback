// Pure comparison of what the chain returned against the manifest. No I/O. The chain layer produces
// `Observation`; this function decides the verdict. It can never return MATCH unless EVERY condition holds.
import { type Manifest, expectedOnchainPaths } from './manifest.ts';
import { comparePaths } from './path.ts';

export type FileVerdict = 'MATCH' | 'HASH_MISMATCH' | 'SIZE_MISMATCH' | 'MISSING' | 'UNEXPECTED' | 'INCOMPLETE' | 'NO_ONCHAIN_HASH' | 'UNREADABLE';

export interface ObservedFile {
  path: string;
  /** size declared on chain by SiteRegistry.fileInfo */
  declaredSize: number;
  /** sha256 declared on chain (0x…); all-zero means the publisher declared none */
  declaredSha256: string;
  /** number of chunks; 0 = file does not exist */
  chunkCount: number;
  /** result of reading the bytes. null when not read */
  read: { size: number; sha256: string } | null;
  /** reader-level status: ok | incomplete | no-hash | too-large | error */
  readStatus: 'ok' | 'incomplete' | 'no-hash' | 'too-large' | 'error';
}

export interface Observation {
  /** all file paths the registry lists for the container at the pinned block */
  listedPaths: string[];
  files: ObservedFile[];
  /** true if the path list was truncated by the reader (then verification cannot be complete) */
  truncated: boolean;
}

export type Verdict = 'MATCH' | 'DIFFERENT' | 'PARTIAL';

export interface FileResult {
  path: string;
  verdict: FileVerdict;
  expectedSha256?: string;
  observedSha256?: string;
  expectedSize?: number;
  observedSize?: number;
  note?: string;
}
export interface CompareResult {
  verdict: Verdict;
  files: FileResult[];
  counts: Record<FileVerdict, number>;
  verifiedFiles: number;
  expectedFiles: number;
  summary: string;
}

const ZERO = '0x' + '0'.repeat(64);

export function compareToManifest(manifest: Manifest, obs: Observation): CompareResult {
  const byPath = new Map(obs.files.map((f) => [f.path, f]));
  const results: FileResult[] = [];

  for (const exp of manifest.files) {
    const o = byPath.get(exp.path);
    const base = { path: exp.path, expectedSha256: exp.sha256, expectedSize: exp.size };
    if (!o || o.chunkCount === 0 || !obs.listedPaths.includes(exp.path)) {
      results.push({ ...base, verdict: 'MISSING', note: 'Not present in the on-chain file list.' });
      continue;
    }
    if (o.readStatus === 'error' || !o.read) {
      results.push({ ...base, verdict: 'UNREADABLE', note: 'Bytes could not be read.' });
      continue;
    }
    const observedSha256 = o.read.sha256,
      observedSize = o.read.size;
    if (o.declaredSha256 === ZERO || o.readStatus === 'no-hash') {
      results.push({ ...base, observedSha256, observedSize, verdict: 'NO_ONCHAIN_HASH', note: 'Publisher declared no on-chain hash.' });
      continue;
    }
    if (o.readStatus === 'incomplete') {
      results.push({ ...base, observedSha256, observedSize, verdict: 'INCOMPLETE', note: 'Bytes read do not match the on-chain declaration: upload unfinished or corrupted.' });
      continue;
    }
    if (o.readStatus === 'too-large') {
      results.push({ ...base, verdict: 'UNREADABLE', note: 'File exceeds the registry read limit.' });
      continue;
    }
    // The reader already requires bytes == on-chain declaration; we compare to the MANIFEST independently.
    if (observedSize !== exp.size || o.declaredSize !== exp.size) {
      results.push({ ...base, observedSha256, observedSize, verdict: 'SIZE_MISMATCH', note: 'Size differs from the approved manifest.' });
      continue;
    }
    if (observedSha256 !== exp.sha256 || o.declaredSha256.toLowerCase() !== exp.sha256) {
      results.push({ ...base, observedSha256, observedSize, verdict: 'HASH_MISMATCH', note: 'SHA-256 differs from the approved manifest.' });
      continue;
    }
    results.push({ ...base, observedSha256, observedSize, verdict: 'MATCH' });
  }

  // anything on chain that the manifest does not know about (other than the manifest document) is drift.
  // expectedOnchainPaths already contains every manifest file plus the manifest document, so `allowed` alone is sufficient.
  const allowed = new Set(expectedOnchainPaths(manifest));
  for (const p of [...obs.listedPaths].sort(comparePaths)) {
    if (!allowed.has(p)) results.push({ path: p, verdict: 'UNEXPECTED', note: 'Present on chain but not in the approved manifest.' });
  }

  const counts: Record<FileVerdict, number> = { MATCH: 0, HASH_MISMATCH: 0, SIZE_MISMATCH: 0, MISSING: 0, UNEXPECTED: 0, INCOMPLETE: 0, NO_ONCHAIN_HASH: 0, UNREADABLE: 0 };
  for (const r of results) counts[r.verdict]++;
  const verified = counts.MATCH;
  const expectedFiles = manifest.files.length;
  const differing = counts.HASH_MISMATCH + counts.SIZE_MISMATCH + counts.UNEXPECTED + counts.NO_ONCHAIN_HASH;
  let verdict: Verdict;
  let summary: string;
  if (obs.truncated) {
    verdict = 'PARTIAL';
    summary = 'The on-chain file list was too long to read completely.';
  } else if (differing > 0) {
    verdict = 'DIFFERENT';
    summary = `${differing} file${differing === 1 ? '' : 's'} differ from, or are not covered by, the approved manifest.`;
  } else if (verified === expectedFiles && counts.MISSING + counts.INCOMPLETE + counts.UNREADABLE === 0) {
    verdict = 'MATCH';
    summary = `All ${expectedFiles} files match the recorded manifest.`;
  } else {
    verdict = 'PARTIAL';
    summary = `${verified} of ${expectedFiles} files match; the rest are missing, incomplete or unreadable.`;
  }
  results.sort((a, b) => comparePaths(a.path, b.path));
  return { verdict, files: results, counts, verifiedFiles: verified, expectedFiles, summary };
}
