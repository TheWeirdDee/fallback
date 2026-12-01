import type { NextConfig } from 'next';

const env = process.env.NEXT_PUBLIC_FALLBACK_ENV ?? 'mainnet';
// Browser reads go to the configured chain nodes. Defaults are the X Layer mainnet nodes pinned in @fallback/chain.
const rpcs = (process.env.NEXT_PUBLIC_RPC_URLS ?? (env === 'mainnet' ? 'https://rpc.xlayer.tech,https://xlayer.drpc.org' : 'http://127.0.0.1:8545,http://localhost:8545'))
  .split(',').map((s) => s.trim()).filter(Boolean).map((u) => { try { return new URL(u).origin; } catch { return ''; } }).filter(Boolean);

const config: NextConfig = {
  transpilePackages: ['@fallback/core', '@fallback/chain', '@fallback/ui', '@tapekit/kernel'],
  poweredByHeader: false,
  reactStrictMode: true,
  async headers() {
    // The portal hosts NO untrusted markup directly: site content lives only inside a sandboxed iframe whose own CSP closes
    // the network. blob:/inline allowances below exist because a framed srcdoc inherits this policy; the frame's meta CSP
    // narrows it again. No wallet code exists in this app, and it never sets or reads cookies.
    const csp = [
      "default-src 'self'",
      `script-src 'self' 'unsafe-inline' blob: data:${process.env.NODE_ENV === 'development' ? " 'unsafe-eval'" : ''}`, // React dev mode needs eval for call stacks; never allowed in production
      "style-src 'self' 'unsafe-inline' blob: data:",
      "img-src 'self' data: blob:",
      "font-src 'self' data: blob:",
      "media-src data: blob:",
      `connect-src 'self' ${rpcs.join(' ')}`,
      'frame-src blob: about: data:',
      "frame-ancestors 'none'",
      "base-uri 'none'",
      "form-action 'none'",
      "object-src 'none'",
    ].join('; ');
    return [{ source: '/:path*', headers: [
      { key: 'Content-Security-Policy', value: csp },
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'Referrer-Policy', value: 'no-referrer' },
      { key: 'X-Frame-Options', value: 'DENY' },
      { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=(), usb=()' },
      { key: 'Cache-Control', value: 'no-store' },
    ] }];
  },
};
export default config;
