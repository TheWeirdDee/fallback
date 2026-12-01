// Builds the recovery portal as a plain static site in apps/recovery/out (no Node server at runtime).
//   npm run build:static -w @fallback/recovery
// Public build-time settings come from the environment: NEXT_PUBLIC_FALLBACK_ENV, NEXT_PUBLIC_RPC_URLS,
// NEXT_PUBLIC_TRUSTED_APPROVERS, NEXT_PUBLIC_PRODUCT_URL. After `next build` it:
//   1. writes out/_headers (Netlify / Cloudflare Pages format) with the portal's security headers;
//   2. copies r.html to r/index.html so /r works on hosts with and without "clean URLs".
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { headersFile } from '../security-headers.mjs';

const app = resolve(import.meta.dirname, '..');
const out = join(app, 'out');
const env = { ...process.env, FALLBACK_STATIC_EXPORT: '1' };
const r = spawnSync('npx', ['next', 'build'], { cwd: app, env, stdio: 'inherit', shell: process.platform === 'win32' });
if (r.status !== 0) process.exit(r.status ?? 1);

for (const f of ['index.html', 'r.html', '404.html']) if (!existsSync(join(out, f))) throw new Error(`static export is missing ${f}`);
mkdirSync(join(out, 'r'), { recursive: true });
copyFileSync(join(out, 'r.html'), join(out, 'r', 'index.html'));
writeFileSync(join(out, '_headers'), headersFile(env));
console.log(
  `\nStatic recovery portal ready in ${out}\n  environment: ${env.NEXT_PUBLIC_FALLBACK_ENV ?? 'mainnet'}\n  security headers: out/_headers (also apply them at your host if it does not read _headers)`,
);
