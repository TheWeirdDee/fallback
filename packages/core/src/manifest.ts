// Deterministic release manifest and release identity (PRD 5.2, 3.3).
//
//   manifest        = content only (files, entry, versions). Same build => same manifestDigest, before and after publication.
//   provenance      = supplied/observed metadata (timestamps, who). NOT part of the digest.
//   release identity = manifestDigest + WHERE it was published (chain, registry, container, circuit). releaseId derives from it.
//
// The manifest document itself is published on-chain at MANIFEST_PATH so the recovery viewer can verify a release from
// (recovery link + chain) alone, without contacting the operator dashboard.
import { z } from 'zod';
import { canonicalJson, digestOf, DIGEST_RE } from './canonical.ts';
import { normalizeArchivePath } from './path.ts';
import { comparePaths } from './path.ts';
import type { ValidationReport } from './validate.ts';

export const MANIFEST_SCHEMA = 'fallback.manifest/1';
export const IDENTITY_SCHEMA = 'fallback.release-identity/1';
export const MANIFEST_PATH = '.fallback/manifest.json';
export const MANIFEST_CONTENT_TYPE = 'application/json; charset=utf-8';
export const RESERVED_PREFIX = '.fallback/';

export interface ManifestFile {
  path: string;
  size: number;
  sha256: string;
  contentType: string;
}
export interface Manifest {
  schema: typeof MANIFEST_SCHEMA;
  chainId: number;
  appVersion: string;
  sourceCommit: string | null;
  entryPath: string;
  /** SPA fallback path set on the registry; null = none */
  fallbackPath: string | null;
  files: ManifestFile[];
}

export interface BuildManifestInput {
  report: ValidationReport;
  chainId: number;
  appVersion: string;
  sourceCommit?: string | null;
  fallbackPath?: string | null;
}

const VERSION_RE = /^[0-9A-Za-z][0-9A-Za-z._+-]{0,63}$/;
const COMMIT_RE = /^[0-9a-f]{7,64}$/;

export function validateAppVersion(v: string): string | null {
  return VERSION_RE.test(v) ? null : 'Version must be 1–64 characters: letters, digits, ".", "_", "+" or "-", starting with a letter or digit.';
}
export function validateSourceCommit(c: string): string | null {
  return COMMIT_RE.test(c) ? null : 'Source commit must be 7–64 lowercase hex characters.';
}

export function buildManifest(input: BuildManifestInput): Manifest {
  const { report } = input;
  if (!report.ok || !report.entryPath) throw new Error('buildManifest: validation report is not ok');
  const verr = validateAppVersion(input.appVersion);
  if (verr) throw new Error(verr);
  if (input.sourceCommit != null) {
    const e = validateSourceCommit(input.sourceCommit);
    if (e) throw new Error(e);
  }
  for (const a of report.accepted) if (a.path.startsWith(RESERVED_PREFIX)) throw new Error(`path "${a.path}" is in the reserved ${RESERVED_PREFIX} namespace`);
  const files: ManifestFile[] = report.accepted.map((a) => ({ path: a.path, size: a.size, sha256: a.sha256, contentType: a.contentType })).sort((a, b) => comparePaths(a.path, b.path));
  const fallbackPath = input.fallbackPath === undefined ? report.entryPath : input.fallbackPath;
  if (fallbackPath !== null && !files.some((f) => f.path === fallbackPath)) throw new Error('fallbackPath must be one of the files');
  return { schema: MANIFEST_SCHEMA, chainId: input.chainId, appVersion: input.appVersion, sourceCommit: input.sourceCommit ?? null, entryPath: report.entryPath, fallbackPath, files };
}

export function manifestCanonicalBytes(m: Manifest): Uint8Array {
  return new TextEncoder().encode(canonicalJson(m));
}
export const manifestDigest = (m: Manifest): Promise<string> => digestOf(m);

export interface ReleaseIdentityInput {
  chainId: number;
  registry: string;
  container: string;
  circuits: string;
  tokenId: string;
  manifestDigest: string;
}
export interface ReleaseIdentity extends ReleaseIdentityInput {
  schema: typeof IDENTITY_SCHEMA;
}

const ADDR_RE = /^0x[0-9a-fA-F]{40}$/;
export function normalizeIdentity(i: ReleaseIdentityInput): ReleaseIdentity {
  for (const k of ['registry', 'container', 'circuits'] as const) if (!ADDR_RE.test(i[k])) throw new Error(`identity.${k} is not an address`);
  if (!/^[1-9][0-9]{0,40}$/.test(i.tokenId)) throw new Error('identity.tokenId must be a positive decimal integer');
  if (!DIGEST_RE.test(i.manifestDigest)) throw new Error('identity.manifestDigest is malformed');
  if (!Number.isSafeInteger(i.chainId) || i.chainId <= 0) throw new Error('identity.chainId is invalid');
  return {
    schema: IDENTITY_SCHEMA,
    chainId: i.chainId,
    registry: i.registry.toLowerCase(),
    container: i.container.toLowerCase(),
    circuits: i.circuits.toLowerCase(),
    tokenId: i.tokenId,
    manifestDigest: i.manifestDigest,
  };
}

/** Full release digest and short id. */
export async function releaseDigest(i: ReleaseIdentityInput): Promise<{ digest: string; releaseId: string }> {
  const digest = await digestOf(normalizeIdentity(i));
  return { digest, releaseId: 'rel_' + digest.slice('sha256:'.length, 'sha256:'.length + 24) };
}

/** Files that must exist on chain for this release: every manifest file plus the manifest document itself. */
export function expectedOnchainPaths(m: Manifest): string[] {
  return [...m.files.map((f) => f.path), MANIFEST_PATH].sort(comparePaths);
}

const ManifestFileSchema = z
  .object({
    path: z.string().refine((p) => {
      const r = normalizeArchivePath(p);
      return r.ok && !r.changed;
    }, 'invalid path'),
    size: z.number().int().min(1).max(8_400_000),
    sha256: z.string().regex(/^0x[0-9a-f]{64}$/),
    contentType: z
      .string()
      .regex(/^[A-Za-z0-9 ./+;=-]+$/)
      .max(120),
  })
  .strict();
export const ManifestSchema = z
  .object({
    schema: z.literal(MANIFEST_SCHEMA),
    chainId: z.number().int().positive(),
    appVersion: z.string().regex(VERSION_RE),
    sourceCommit: z.string().regex(COMMIT_RE).nullable(),
    entryPath: z.string(),
    fallbackPath: z.string().nullable(),
    files: z.array(ManifestFileSchema).min(1).max(2000),
  })
  .strict();

export type ParsedManifest = { ok: true; manifest: Manifest } | { ok: false; reason: string };
/** Parses a manifest document read from chain. Must be canonical JSON, sorted, unique, and self-consistent. */
export function parseManifestBytes(bytes: Uint8Array): ParsedManifest {
  let text: string;
  try {
    text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return { ok: false, reason: 'not valid UTF-8' };
  }
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    return { ok: false, reason: 'not valid JSON' };
  }
  const r = ManifestSchema.safeParse(json);
  if (!r.success) return { ok: false, reason: 'does not match the manifest schema' };
  const m = r.data as Manifest;
  let canon: string;
  try {
    canon = canonicalJson(m);
  } catch {
    return { ok: false, reason: 'cannot be canonicalised' };
  }
  if (canon !== text) return { ok: false, reason: 'is not in canonical form' };
  for (let i = 1; i < m.files.length; i++) if (comparePaths(m.files[i - 1]!.path, m.files[i]!.path) >= 0) return { ok: false, reason: 'file list is not strictly sorted' };
  if (!m.files.some((f) => f.path === m.entryPath)) return { ok: false, reason: 'entry path is not a listed file' };
  if (m.fallbackPath !== null && !m.files.some((f) => f.path === m.fallbackPath)) return { ok: false, reason: 'fallback path is not a listed file' };
  if (m.files.some((f) => f.path.startsWith(RESERVED_PREFIX))) return { ok: false, reason: 'lists a reserved path' };
  return { ok: true, manifest: m };
}
