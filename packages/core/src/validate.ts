// Static-build validation (PRD 5.1). Input: a list of {path, bytes} (from a ZIP or a folder upload).
// Output: a report that is the only thing the publish step may build on. Nothing is "fixed" silently,
// except two documented, reported normalisations: NFC and removal of a single common top-level folder.
import { collisionKey, comparePaths, normalizeArchivePath } from './path.ts';
import { prohibitedNameReason, typeInfoFor, extensionOf } from './content-types.ts';
import { sha256Prefixed } from './hash.ts';
import { readZip, type ZipLimits } from './zip.ts';

export interface Limits extends ZipLimits {
  maxPublishedBytes: number;
}
export const DEFAULT_LIMITS: Limits = Object.freeze({
  maxArchiveBytes: 8 * 1024 * 1024,
  maxFiles: 200,
  maxFileBytes: 2 * 1024 * 1024,
  maxExpandedBytes: 6 * 1024 * 1024,
  // on-chain storage costs gas per byte; keep the first version small and predictable
  maxPublishedBytes: 6 * 1024 * 1024,
});
/** Hard ceiling from the SiteRegistry: 350 chunks x 24,000 bytes per file (TapeKit SPEC §5). */
export const REGISTRY_MAX_FILE_BYTES = 350 * 24_000;

export type IssueCode =
  | 'PATH_INVALID'
  | 'PATH_DUPLICATE'
  | 'PATH_CASE_COLLISION'
  | 'TYPE_UNSUPPORTED'
  | 'NAME_PROHIBITED'
  | 'SECRET_DETECTED'
  | 'FILE_TOO_LARGE'
  | 'FILE_EMPTY_ENTRY'
  | 'TOTAL_TOO_LARGE'
  | 'TOO_MANY_FILES'
  | 'NO_ENTRY_POINT'
  | 'NO_FILES'
  | 'ZIP_ISSUE'
  | 'ARCHIVE_REJECTED'
  | 'ENTRY_TOO_LARGE_FOR_REGISTRY';

export interface FileIssue {
  code: IssueCode;
  message: string;
}
export interface InventoryFile {
  path: string;
  rawPath: string;
  size: number;
  contentType: string | null;
  sha256: string | null;
  status: 'accepted' | 'rejected';
  issues: FileIssue[];
}
export interface Warning {
  code: 'EXTERNAL_REFERENCES' | 'BACKEND_CALLS' | 'WALLET_CODE' | 'SERVICE_WORKER' | 'ROOT_FOLDER_STRIPPED' | 'PATH_NORMALIZED';
  message: string;
  paths?: string[];
  detail?: string[];
}
export interface ValidationReport {
  ok: boolean;
  entryPath: string | null;
  files: InventoryFile[];
  accepted: Array<{ path: string; size: number; contentType: string; sha256: string; bytes: Uint8Array }>;
  globalIssues: FileIssue[];
  warnings: Warning[];
  totals: { files: number; acceptedFiles: number; rejectedFiles: number; acceptedBytes: number };
  disclaimer: string;
}

export const SCAN_DISCLAIMER = 'Automated checks catch common mistakes only. They do not guarantee an archive is free of secrets, malware, or vulnerabilities.';

const SECRET_PATTERNS: ReadonlyArray<{ name: string; re: RegExp }> = [
  { name: 'private key block', re: /-----BEGIN (?:RSA |EC |DSA |OPENSSH |ENCRYPTED |PGP )?PRIVATE KEY(?: BLOCK)?-----/ },
  { name: 'AWS access key id', re: /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/ },
  { name: 'GitHub token', re: /\bgh[pousr]_[A-Za-z0-9]{36,}\b/ },
  { name: 'Slack token', re: /\bxox[abprs]-[A-Za-z0-9-]{10,}\b/ },
  { name: 'Stripe live secret key', re: /\bsk_live_[A-Za-z0-9]{16,}\b/ },
  { name: 'labelled 256-bit key', re: /(?:private[_-]?key|secret[_-]?key|mnemonic|seed[_ -]?phrase)["']?\s*[:=]\s*["']?(?:0x)?[0-9a-fA-F]{64}\b/i },
];

function scanSecrets(text: string): string | null {
  for (const { name, re } of SECRET_PATTERNS) if (re.test(text)) return name;
  return null;
}

const SCAN_EXT = new Set(['html', 'htm', 'css', 'js', 'mjs', 'json', 'map', 'txt', 'md', 'xml', 'svg', 'webmanifest']);
const SCAN_MAX_BYTES = 4 * 1024 * 1024;
const BENIGN_HOSTS = /^(?:www\.w3\.org|w3\.org|schema\.org|xmlns\.com|purl\.org|localhost|127\.0\.0\.1)$/i;

function externalHosts(text: string): string[] {
  const hosts = new Set<string>();
  for (const m of text.matchAll(/\bhttps?:\/\/([a-z0-9.-]+)(?::\d+)?/gi)) {
    const h = m[1]!.toLowerCase();
    if (!BENIGN_HOSTS.test(h)) hosts.add(h);
  }
  return [...hosts];
}

export interface RawFile {
  path: string;
  bytes: Uint8Array;
}
export interface ValidateOptions {
  limits?: Partial<Limits>;
  entryPath?: string;
}

export async function validateFiles(input: RawFile[], opts: ValidateOptions = {}): Promise<ValidationReport> {
  const limits: Limits = { ...DEFAULT_LIMITS, ...opts.limits };
  const entryWanted = opts.entryPath ?? 'index.html';
  const globalIssues: FileIssue[] = [];
  const warnings: Warning[] = [];
  const files: InventoryFile[] = [];
  const accepted: ValidationReport['accepted'] = [];

  if (input.length === 0) globalIssues.push({ code: 'NO_FILES', message: 'The build contains no files.' });
  if (input.length > limits.maxFiles) globalIssues.push({ code: 'TOO_MANY_FILES', message: `The build has ${input.length} files; the limit is ${limits.maxFiles}.` });

  // optional single common root folder (typical when zipping a "dist" folder itself)
  let prefix = '';
  const firstSegs = new Set(input.map((f) => (typeof f.path === 'string' ? f.path.split('/')[0] : '')));
  if (input.length > 0 && firstSegs.size === 1 && input.every((f) => typeof f.path === 'string' && f.path.includes('/'))) {
    const root = [...firstSegs][0]!;
    const rootHasEntry = input.some((f) => f.path === entryWanted);
    if (root && !rootHasEntry) {
      prefix = root + '/';
      warnings.push({ code: 'ROOT_FOLDER_STRIPPED', message: `All files were inside the folder "${root}/". The folder name was removed so the entry point is at the site root.` });
    }
  }

  const seenExact = new Set<string>();
  const seenKey = new Map<string, string>(); // collisionKey -> first path
  let totalBytes = 0;
  const external = new Map<string, Set<string>>();
  const backend: string[] = [];
  const wallet: string[] = [];
  const sw: string[] = [];
  const normalized: string[] = [];

  for (const f of input.slice(0, limits.maxFiles + 50)) {
    const raw = typeof f.path === 'string' ? f.path : '';
    const rel = prefix && raw.startsWith(prefix) ? raw.slice(prefix.length) : raw;
    const entry: InventoryFile = { path: rel, rawPath: raw, size: f.bytes.length, contentType: null, sha256: null, status: 'accepted', issues: [] };
    const reject = (code: IssueCode, message: string) => {
      entry.status = 'rejected';
      entry.issues.push({ code, message });
    };

    const np = normalizeArchivePath(rel);
    if (!np.ok) {
      reject('PATH_INVALID', np.message);
      files.push(entry);
      continue;
    }
    entry.path = np.path;
    if (np.changed) normalized.push(np.path);

    if (seenExact.has(entry.path)) {
      reject('PATH_DUPLICATE', `Another file normalises to the same path "${entry.path}".`);
      files.push(entry);
      continue;
    }
    const ck = collisionKey(entry.path);
    const prior = seenKey.get(ck);
    if (prior !== undefined) {
      reject('PATH_CASE_COLLISION', `"${entry.path}" differs from "${prior}" only by letter case; some systems treat them as one file.`);
      files.push(entry);
      continue;
    }
    seenExact.add(entry.path);
    seenKey.set(ck, entry.path);

    const why = prohibitedNameReason(entry.path);
    if (why) reject('NAME_PROHIBITED', `Prohibited file: ${why}.`);
    const info = typeInfoFor(entry.path);
    if (!info) reject('TYPE_UNSUPPORTED', `File type ".${extensionOf(entry.path) || '(none)'}" is not supported for static recovery.`);
    if (f.bytes.length > limits.maxFileBytes) reject('FILE_TOO_LARGE', `File is ${f.bytes.length} bytes; the per-file limit is ${limits.maxFileBytes}.`);
    if (f.bytes.length > REGISTRY_MAX_FILE_BYTES) reject('ENTRY_TOO_LARGE_FOR_REGISTRY', 'File exceeds the on-chain registry limit of 8,400,000 bytes.');
    if (f.bytes.length === 0) reject('FILE_EMPTY_ENTRY', 'Empty files cannot be stored on chain: the registry treats a file with zero chunks as non-existent. Remove it or add content.');

    // Secret scanning is independent of acceptance: a text file that is also, say, over the size cap must still be
    // checked for secrets so the "secrets are checked" promise holds for every file, not only the ones that pass.
    if (info?.text && SCAN_EXT.has(extensionOf(entry.path)) && f.bytes.length <= SCAN_MAX_BYTES) {
      const text = new TextDecoder('utf-8').decode(f.bytes);
      const secret = scanSecrets(text);
      if (secret) reject('SECRET_DETECTED', `Looks like it contains a ${secret}. The matching text is not shown. Remove it and rebuild.`);
      else if (entry.status === 'accepted') {
        const ext = extensionOf(entry.path);
        if (['html', 'htm', 'css', 'js', 'mjs', 'svg'].includes(ext)) {
          for (const h of externalHosts(text)) {
            if (!external.has(h)) external.set(h, new Set());
            external.get(h)!.add(entry.path);
          }
          if (/\bfetch\s*\(|XMLHttpRequest|new\s+WebSocket|["'`]\/api\//.test(text)) backend.push(entry.path);
          if (/window\.ethereum|eth_requestAccounts|WalletConnect|wagmi/i.test(text)) wallet.push(entry.path);
          if (/serviceWorker\s*\.\s*register/.test(text)) sw.push(entry.path);
        }
      }
    }

    if (entry.status === 'accepted' && info) {
      entry.contentType = info.contentType;
      entry.sha256 = await sha256Prefixed(f.bytes);
      totalBytes += f.bytes.length;
      accepted.push({ path: entry.path, size: f.bytes.length, contentType: info.contentType, sha256: entry.sha256, bytes: f.bytes });
    }
    files.push(entry);
  }

  if (totalBytes > limits.maxPublishedBytes) globalIssues.push({ code: 'TOTAL_TOO_LARGE', message: `Accepted files total ${totalBytes} bytes; the limit is ${limits.maxPublishedBytes}.` });
  if (!accepted.some((a) => a.path === entryWanted)) globalIssues.push({ code: 'NO_ENTRY_POINT', message: `No usable entry point: "${entryWanted}" must exist at the site root and pass validation.` });

  if (normalized.length) warnings.push({ code: 'PATH_NORMALIZED', message: 'Some paths were converted to Unicode NFC form.', paths: normalized });
  if (external.size)
    warnings.push({
      code: 'EXTERNAL_REFERENCES',
      message: 'The build references resources outside the release. They will not be part of the recovery copy and may not load.',
      detail: [...external.entries()].map(([h, p]) => `${h} (${[...p].slice(0, 3).join(', ')})`),
    });
  if (backend.length) warnings.push({ code: 'BACKEND_CALLS', message: 'The build appears to call network or API endpoints. In the recovery copy those features will be unavailable.', paths: backend });
  if (wallet.length) warnings.push({ code: 'WALLET_CODE', message: 'The build references wallet APIs. The recovery viewer injects no wallet, so wallet features will not work.', paths: wallet });
  if (sw.length) warnings.push({ code: 'SERVICE_WORKER', message: 'The build registers a service worker, which the sandboxed recovery viewer does not allow.', paths: sw });

  const rejected = files.filter((f) => f.status === 'rejected').length;
  accepted.sort((a, b) => comparePaths(a.path, b.path));
  files.sort((a, b) => comparePaths(a.path, b.path));
  const ok = globalIssues.length === 0 && rejected === 0;
  return {
    ok,
    entryPath: accepted.some((a) => a.path === entryWanted) ? entryWanted : null,
    files,
    accepted,
    globalIssues,
    warnings,
    totals: { files: files.length, acceptedFiles: accepted.length, rejectedFiles: rejected, acceptedBytes: totalBytes },
    disclaimer: SCAN_DISCLAIMER,
  };
}

export async function validateArchive(zip: Uint8Array, opts: ValidateOptions = {}): Promise<ValidationReport> {
  const limits: Limits = { ...DEFAULT_LIMITS, ...opts.limits };
  const z = readZip(zip, limits);
  if (z.fatal) {
    return {
      ok: false,
      entryPath: null,
      files: [],
      accepted: [],
      globalIssues: [{ code: 'ARCHIVE_REJECTED', message: z.issues.map((i) => i.message).join(' ') }],
      warnings: [],
      totals: { files: 0, acceptedFiles: 0, rejectedFiles: 0, acceptedBytes: 0 },
      disclaimer: SCAN_DISCLAIMER,
    };
  }
  const report = await validateFiles(
    z.entries.map((e) => ({ path: e.name, bytes: e.bytes })),
    opts,
  );
  // entries skipped by the zip reader (symlink, encrypted, corrupt, bad name, oversized) are rejections too
  for (const zi of z.issues) {
    report.files.push({
      path: zi.entry ?? '(unnamed entry)',
      rawPath: zi.entry ?? '',
      size: 0,
      contentType: null,
      sha256: null,
      status: 'rejected',
      issues: [{ code: 'ZIP_ISSUE', message: zi.message }],
    });
  }
  report.totals.files = report.files.length;
  report.totals.rejectedFiles = report.files.filter((f) => f.status === 'rejected').length;
  report.ok = report.globalIssues.length === 0 && report.totals.rejectedFiles === 0;
  return report;
}
