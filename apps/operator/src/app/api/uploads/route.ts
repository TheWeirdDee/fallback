import { validateArchive, validateFiles, DEFAULT_LIMITS, type RawFile } from '@fallback/core';
import { apiError, handle, json, mutating, rateLimit, readBodyLimited } from '@/lib/http';
import { createReleaseFromBuild, ServiceError } from '@/lib/service';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const MAX_BODY = DEFAULT_LIMITS.maxArchiveBytes + 2 * 1024 * 1024;

/** Accepts ONE static build: either `archive` (a .zip) or many `file` parts with a parallel `path` per part (folder upload). */
export const POST = mutating(
  async (req, _ctx, operator) => {
    rateLimit('upload:' + operator, 20);
    // The byte limit is enforced while the body streams in, before any multipart parsing (audit 2026-12-01, finding 5).
    let raw: Uint8Array;
    try {
      raw = await readBodyLimited(req, MAX_BODY);
    } catch (e) {
      if (e instanceof ServiceError && e.status === 413)
        return apiError(413, 'TOO_LARGE', `Upload is larger than the ${Math.round(DEFAULT_LIMITS.maxArchiveBytes / 1048576)} MB limit. Nothing was stored.`);
      throw e;
    }
    let form: FormData;
    try {
      form = await new Request(req.url, { method: 'POST', headers: { 'content-type': req.headers.get('content-type') ?? '' }, body: raw as BodyInit }).formData();
    } catch {
      return apiError(400, 'BAD_FORM', 'Upload could not be read.');
    }
    // small text fields are bounded too, so a huge "publisher" string cannot slip through
    for (const k of ['publisher', 'version', 'sourceCommit'] as const) {
      const v = form.get(k);
      if (typeof v === 'string' && v.length > 200) return apiError(400, 'BAD_FORM', `The ${k} field is too long.`);
    }
    const publisher = String(form.get('publisher') ?? '').trim();
    const version = String(form.get('version') ?? '').trim();
    const commit = String(form.get('sourceCommit') ?? '').trim() || null;
    const archive = form.get('archive');
    const parts = form.getAll('file').filter((f): f is File => f instanceof File);
    const paths = form.getAll('path').map(String);

    let report;
    if (archive instanceof File) {
      if (archive.size > DEFAULT_LIMITS.maxArchiveBytes) return apiError(413, 'TOO_LARGE', 'Archive is larger than the size limit. Nothing was stored.');
      report = await validateArchive(new Uint8Array(await archive.arrayBuffer()));
    } else if (parts.length) {
      if (parts.length !== paths.length) return apiError(400, 'BAD_FORM', 'Each file needs a path.');
      if (parts.length > DEFAULT_LIMITS.maxFiles + 50) return apiError(413, 'TOO_MANY', 'Too many files. Nothing was stored.');
      const raw: RawFile[] = [];
      let total = 0;
      for (let i = 0; i < parts.length; i++) {
        total += parts[i]!.size;
        if (total > DEFAULT_LIMITS.maxExpandedBytes * 2) return apiError(413, 'TOO_LARGE', 'The folder is larger than the size limit. Nothing was stored.');
        raw.push({ path: paths[i]!, bytes: new Uint8Array(await parts[i]!.arrayBuffer()) });
      }
      report = await validateFiles(raw);
    } else {
      return apiError(400, 'NO_BUILD', 'Choose a .zip archive or a folder.');
    }
    try {
      const rel = await createReleaseFromBuild({ publisher, version, sourceCommit: commit, report, actor: operator });
      const v = JSON.parse(rel.validation_json) as { ok: boolean };
      return json({ id: rel.id, state: rel.state, ok: v.ok, manifestDigest: rel.manifest_digest }, 201);
    } catch (e) {
      if (e instanceof ServiceError) return apiError(e.status, e.code, e.message);
      throw e;
    }
  },
  { allowPreview: true },
);

export const GET = handle(async () => apiError(405, 'METHOD', 'Use POST.'));
