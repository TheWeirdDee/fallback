import type { NextConfig } from 'next';

import { securityHeaders } from './security-headers.mjs';

// FALLBACK_STATIC_EXPORT=1 produces a plain static site in out/ (audit 2026-12-01, finding 7): no Node server needed. Static
// export cannot send headers itself, so `npm run build:static` writes the same headers to out/_headers for the host, and the
// pages carry the CSP in a <meta> tag as a fallback for hosts that ignore _headers.
const staticExport = process.env.FALLBACK_STATIC_EXPORT === '1';

const config: NextConfig = {
  transpilePackages: ['@fallback/core', '@fallback/chain', '@fallback/ui', '@tapekit/kernel'],
  poweredByHeader: false,
  reactStrictMode: true,
  // local dev serves the portal on 127.0.0.1 (a different hostname from the dashboard's localhost; see apps/operator config)
  allowedDevOrigins: ['127.0.0.1'],
  ...(staticExport
    ? { output: 'export' as const }
    : {
        async headers() {
          return [{ source: '/:path*', headers: securityHeaders({ dev: process.env.NODE_ENV === 'development' }) }];
        },
      }),
};
export default config;
