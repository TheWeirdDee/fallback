// Archive / release path normalisation. Strict on purpose: anything ambiguous is rejected, never "fixed"
// silently, because the same path string is later used as a SiteRegistry key and a viewer lookup key.
// TapeKit SPEC §6 percent-decodes, NFC-normalises and collapses slashes when a *visitor* requests a path;
// a path we publish must therefore already be in that fixed point (no %, ?, #, no //, NFC).

export type PathReason =
  | 'EMPTY'
  | 'TOO_LONG'
  | 'ABSOLUTE'
  | 'DRIVE_LETTER'
  | 'BACKSLASH'
  | 'CONTROL_CHAR'
  | 'BIDI_OR_INVISIBLE'
  | 'TRAVERSAL'
  | 'DOT_SEGMENT'
  | 'EMPTY_SEGMENT'
  | 'TRAILING_SLASH'
  | 'AMBIGUOUS_CHAR'
  | 'RESERVED_NAME'
  | 'TRAILING_DOT_OR_SPACE'
  | 'GATEWAY_RESERVED'
  | 'SEGMENT_TOO_LONG'
  | 'INVALID_UTF16';

export interface PathOk {
  ok: true;
  path: string;
  changed: boolean;
}
export interface PathBad {
  ok: false;
  reason: PathReason;
  message: string;
}
export type PathResult = PathOk | PathBad;

export const MAX_PATH_CHARS = 240;
export const MAX_SEGMENT_CHARS = 120;

const bad = (reason: PathReason, message: string): PathBad => ({ ok: false, reason, message });
// eslint-disable-next-line no-control-regex
const CONTROL = /[\u0000-\u001f\u007f-\u009f]/;
// zero-width, bidi controls, BOM, line/paragraph separators: spoofing risk in file names shown to users
const INVISIBLE = new RegExp('[\u200b-\u200f\u2028-\u202e\u2060-\u2069\ufeff]');
const WIN_RESERVED = /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(\..*)?$/i;

export function normalizeArchivePath(raw: unknown): PathResult {
  if (typeof raw !== 'string' || raw.length === 0) return bad('EMPTY', 'Path is empty.');
  // lone surrogates cannot be encoded as UTF-8 and become U+FFFD: ambiguous
  if (!raw.isWellFormed()) return bad('INVALID_UTF16', 'Path contains invalid Unicode.');
  if (raw.includes('\\')) return bad('BACKSLASH', 'Path uses a backslash. Use "/" as the separator.');
  if (CONTROL.test(raw)) return bad('CONTROL_CHAR', 'Path contains a control character.');
  if (INVISIBLE.test(raw)) return bad('BIDI_OR_INVISIBLE', 'Path contains an invisible or bidirectional-control character.');
  if (raw.startsWith('/')) return bad('ABSOLUTE', 'Path is absolute. Paths must be relative to the site root.');
  if (/^[A-Za-z]:/.test(raw)) return bad('DRIVE_LETTER', 'Path starts with a drive letter.');
  if (raw.endsWith('/')) return bad('TRAILING_SLASH', 'Path names a directory, not a file.');
  if (/[%?#]/.test(raw)) return bad('AMBIGUOUS_CHAR', 'Path contains "%", "?" or "#", which viewers treat as encoding or URL syntax.');

  const nfc = raw.normalize('NFC');
  if (nfc.length > MAX_PATH_CHARS) return bad('TOO_LONG', `Path is longer than ${MAX_PATH_CHARS} characters.`);
  const segments = nfc.split('/');
  for (const seg of segments) {
    if (seg === '') return bad('EMPTY_SEGMENT', 'Path contains an empty segment ("//").');
    if (seg === '..') return bad('TRAVERSAL', 'Path contains "..", which could escape the site root.');
    if (seg === '.') return bad('DOT_SEGMENT', 'Path contains a "." segment.');
    if (seg.length > MAX_SEGMENT_CHARS) return bad('SEGMENT_TOO_LONG', `A path segment is longer than ${MAX_SEGMENT_CHARS} characters.`);
    if (/[. ]$/.test(seg)) return bad('TRAILING_DOT_OR_SPACE', 'A path segment ends with "." or a space, which some systems silently rename.');
    if (WIN_RESERVED.test(seg)) return bad('RESERVED_NAME', `"${seg}" is a reserved name on some operating systems.`);
  }
  // paths the TapeKit service-worker gateway reserves for itself are never read from a site
  if (nfc === 'sw.js' || nfc === '.tape' || nfc.startsWith('.tape/')) {
    return bad('GATEWAY_RESERVED', '"sw.js" and ".tape/" are reserved by the TapeOut gateway and would never be served.');
  }
  return { ok: true, path: nfc, changed: nfc !== raw };
}

/** Key used to detect case-insensitive collisions between otherwise different paths. */
export function collisionKey(path: string): string {
  return path.normalize('NFC').toLowerCase();
}

/** Lexicographic byte order of the UTF-8 encoding: deterministic regardless of locale or UTF-16 quirks. */
export function comparePaths(a: string, b: string): number {
  const ea = new TextEncoder().encode(a);
  const eb = new TextEncoder().encode(b);
  const n = Math.min(ea.length, eb.length);
  for (let i = 0; i < n; i++) {
    const d = ea[i]! - eb[i]!;
    if (d !== 0) return d;
  }
  return ea.length - eb.length;
}
