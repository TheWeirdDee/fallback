// Writes vercel.json for deploying the recovery portal (static export) to Vercel, with the same security headers that
// next start and out/_headers use (apps/recovery/security-headers.mjs is the single source). Run after changing headers:
//   node scripts/write-vercel-config.mjs
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { securityHeaders } from '../apps/recovery/security-headers.mjs';

const config = {
  $schema: 'https://openapi.vercel.sh/vercel.json',
  framework: null,
  installCommand: 'npm ci --no-audit --no-fund',
  buildCommand: 'npm run build:static -w @fallback/recovery',
  outputDirectory: 'apps/recovery/out',
  cleanUrls: true,
  trailingSlash: false,
  headers: [{ source: '/(.*)', headers: securityHeaders({ env: { NEXT_PUBLIC_FALLBACK_ENV: 'mainnet' } }) }],
};
writeFileSync(resolve(import.meta.dirname, '..', 'vercel.json'), JSON.stringify(config, null, 2) + '\n');
console.log('vercel.json written');
