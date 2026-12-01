// Minimal static file server for the exported recovery portal (apps/recovery/out). Used by the E2E stack and the
// recovery Docker image, so tests exercise the exact artifact that gets deployed, including its _headers file.
//   node scripts/serve-static.mjs <dir> [port] [host]
// Behaviour: GET/HEAD only; clean URLs (/r -> r.html or r/index.html); 404.html for unknown paths; headers from <dir>/_headers
// (Netlify / Cloudflare Pages format, path patterns with a trailing *); never lists directories; never serves outside <dir>.
import { createServer } from 'node:http';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { extname, join, normalize, resolve, sep } from 'node:path';

const root = resolve(process.argv[2] ?? 'out');
const port = Number(process.argv[3] ?? process.env.PORT ?? 3100);
const host = process.argv[4] ?? process.env.HOST ?? '0.0.0.0';
if (!existsSync(join(root, 'index.html'))) {
  console.error(`No index.html in ${root}. Build it first: npm run build:static -w @fallback/recovery`);
  process.exit(1);
}

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.txt': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.map': 'application/json',
};

/** Parses a _headers file into [{ pattern, headers }]. */
function parseHeaders(text) {
  const rules = [];
  let cur = null;
  for (const line of text.split(/\r?\n/)) {
    if (!line.trim() || line.trim().startsWith('#')) continue;
    if (!/^\s/.test(line)) {
      cur = { pattern: line.trim(), headers: [] };
      rules.push(cur);
    } else if (cur) {
      const i = line.indexOf(':');
      if (i > 0) cur.headers.push([line.slice(0, i).trim(), line.slice(i + 1).trim()]);
    }
  }
  return rules;
}
const headerRules = existsSync(join(root, '_headers')) ? parseHeaders(readFileSync(join(root, '_headers'), 'utf8')) : [];
const matches = (pattern, path) => (pattern.endsWith('*') ? path.startsWith(pattern.slice(0, -1)) : path === pattern);

function resolveFile(urlPath) {
  const clean = normalize(decodeURIComponent(urlPath)).replace(/^([/\\])+/, '');
  const candidates = [clean, clean + '.html', join(clean, 'index.html')];
  for (const c of candidates) {
    const full = resolve(root, c);
    if (full !== root && !full.startsWith(root + sep)) return null; // path traversal
    if (existsSync(full) && statSync(full).isFile()) return full;
  }
  return null;
}

createServer((req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { allow: 'GET, HEAD' }).end();
    return;
  }
  let path;
  try {
    path = new URL(req.url ?? '/', 'http://x').pathname;
  } catch {
    res.writeHead(400).end();
    return;
  }
  if (path.split('/').some((seg) => seg === '_headers')) path = '/__never__'; // the headers file itself is not content
  let file = resolveFile(path === '/' ? '/index.html' : path);
  let status = 200;
  if (!file) {
    file = join(root, '404.html');
    status = 404;
  }
  const headers = { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' };
  for (const rule of headerRules) if (matches(rule.pattern, path)) for (const [k, v] of rule.headers) headers[k.toLowerCase()] = v;
  const body = readFileSync(file);
  res.writeHead(status, { ...headers, 'content-length': body.length });
  res.end(req.method === 'HEAD' ? undefined : body);
}).listen(port, host, () => console.log(`static recovery portal: ${root} on http://${host === '0.0.0.0' ? 'localhost' : host}:${port}`));
