import type { NextConfig } from 'next';

const config: NextConfig = {
  transpilePackages: ['@fallback/core', '@fallback/chain', '@fallback/ui', '@tapekit/kernel'],
  poweredByHeader: false,
  reactStrictMode: true,
  serverExternalPackages: ['node:sqlite'],
  async headers() {
    // The dashboard never renders untrusted site content. Strict CSP; no framing; no wallet-injected third parties.
    const csp = [
      "default-src 'self'",
      `script-src 'self' 'unsafe-inline'${process.env.NODE_ENV === 'development' ? " 'unsafe-eval'" : ''}`, // React dev mode needs eval for call stacks; never allowed in production
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data:",
      "font-src 'self'",
      "connect-src 'self'",
      "frame-ancestors 'none'",
      "base-uri 'none'",
      "form-action 'self'",
      "object-src 'none'",
    ].join('; ');
    // the drill fixture route sets its own (sandboxing) CSP and must not be overridden by the dashboard policy
    return [{ source: '/((?!drill-fixture/).*)', headers: [
      { key: 'Content-Security-Policy', value: csp },
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'Referrer-Policy', value: 'no-referrer' },
      { key: 'X-Frame-Options', value: 'DENY' },
      { key: 'Cache-Control', value: 'no-store' },
    ] }];
  },
};
export default config;
