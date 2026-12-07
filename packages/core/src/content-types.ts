// Allow-list of static file types a release may contain, with the content type that will be recorded
// on-chain. Anything not listed is rejected (PRD 5.1: "unsupported file types"). TapeKit SPEC §5.6 only
// accepts content types made of [A-Za-z0-9 . + / ; = -], every value below complies.

export interface TypeInfo {
  contentType: string;
  text: boolean;
}

const T = (contentType: string, text: boolean): TypeInfo => ({ contentType, text });

export const ALLOWED_TYPES: Readonly<Record<string, TypeInfo>> = Object.freeze({
  html: T('text/html; charset=utf-8', true),
  htm: T('text/html; charset=utf-8', true),
  css: T('text/css; charset=utf-8', true),
  js: T('text/javascript; charset=utf-8', true),
  mjs: T('text/javascript; charset=utf-8', true),
  json: T('application/json; charset=utf-8', true),
  webmanifest: T('application/manifest+json; charset=utf-8', true),
  map: T('application/json; charset=utf-8', true),
  txt: T('text/plain; charset=utf-8', true),
  md: T('text/markdown; charset=utf-8', true),
  xml: T('application/xml; charset=utf-8', true),
  svg: T('image/svg+xml', true),
  png: T('image/png', false),
  jpg: T('image/jpeg', false),
  jpeg: T('image/jpeg', false),
  gif: T('image/gif', false),
  webp: T('image/webp', false),
  avif: T('image/avif', false),
  ico: T('image/x-icon', false),
  woff: T('font/woff', false),
  woff2: T('font/woff2', false),
  ttf: T('font/ttf', false),
  otf: T('font/otf', false),
  // .wasm is deliberately NOT allowed: the recovery viewer's CSP does not grant 'wasm-unsafe-eval', so a
  // wasm file would pass validation and verify as MATCH yet be inert. Rejecting it keeps the validator and
  // the viewer consistent (fail-closed at upload instead of silently serving a dead file).
  mp3: T('audio/mpeg', false),
  mp4: T('video/mp4', false),
  webm: T('video/webm', false),
  pdf: T('application/pdf', false),
});

export function extensionOf(path: string): string {
  const base = path.slice(path.lastIndexOf('/') + 1);
  const i = base.lastIndexOf('.');
  return i <= 0 ? '' : base.slice(i + 1).toLowerCase();
}

export function typeInfoFor(path: string): TypeInfo | null {
  return ALLOWED_TYPES[extensionOf(path)] ?? null;
}

/** File names / directories that must never be published regardless of extension. */
const PROHIBITED_NAME_PATTERNS: ReadonlyArray<{ re: RegExp; why: string }> = [
  { re: /(^|\/)\.env(\..*)?$/i, why: 'environment file (may contain secrets)' },
  { re: /(^|\/)\.git(\/|$)/, why: 'version-control data' },
  { re: /(^|\/)node_modules(\/|$)/, why: 'dependency directory' },
  { re: /(^|\/)\.ds_store$/i, why: 'operating-system metadata' },
  { re: /(^|\/)(id_rsa|id_ed25519|id_ecdsa)(\.pub)?$/i, why: 'SSH key file' },
  { re: /\.(pem|key|p12|pfx|jks|keystore|kdbx)$/i, why: 'key or certificate store' },
  { re: /(^|\/)(credentials|secrets?)(\.[a-z]+)?$/i, why: 'credentials file' },
  { re: /(^|\/)\.(npmrc|netrc|aws|ssh)(\/|$)/i, why: 'tool credentials' },
  { re: /\.(sqlite3?|db)$/i, why: 'database file' },
  { re: /(^|\/)(wallet|keystore)\.json$/i, why: 'wallet keystore' },
];

export function prohibitedNameReason(path: string): string | null {
  for (const { re, why } of PROHIBITED_NAME_PATTERNS) if (re.test(path)) return why;
  return null;
}
