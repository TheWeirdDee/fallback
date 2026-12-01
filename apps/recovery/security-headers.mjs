// One source of truth for the recovery portal's HTTP security headers. Used by next.config.ts (next start), by the static
// export (written to out/_headers for the static host) and by the meta CSP in the exported HTML. Change it here only.
//
// The portal hosts NO untrusted markup directly: site content lives only inside a sandboxed iframe whose own CSP closes the
// network. blob:/inline allowances exist because a framed srcdoc inherits this policy; the frame's meta CSP narrows it again.
// No wallet code exists in this app, and it never sets or reads cookies.

/** Chain node origins the browser may read from. Defaults are the X Layer mainnet nodes pinned in @fallback/chain. */
export function rpcOrigins(env = process.env) {
  // Empty counts as unset: Docker build args and CI often pass declared-but-empty variables.
  const chainEnv = env.NEXT_PUBLIC_FALLBACK_ENV || 'mainnet';
  const raw = env.NEXT_PUBLIC_RPC_URLS?.trim() || (chainEnv === 'mainnet' ? 'https://rpc.xlayer.tech,https://xlayer.drpc.org' : 'http://127.0.0.1:8545,http://localhost:8545');
  return raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
    .map((u) => {
      try {
        return new URL(u).origin;
      } catch {
        return '';
      }
    })
    .filter(Boolean);
}

/** @param {{ dev?: boolean, meta?: boolean, env?: NodeJS.ProcessEnv }} [o] meta: omit directives browsers ignore in a <meta> tag */
export function contentSecurityPolicy({ dev = false, meta = false, env = process.env } = {}) {
  return [
    "default-src 'self'",
    `script-src 'self' 'unsafe-inline' blob: data:${dev ? " 'unsafe-eval'" : ''}`, // React dev mode needs eval for call stacks; never in production
    "style-src 'self' 'unsafe-inline' blob: data:",
    "img-src 'self' data: blob:",
    "font-src 'self' data: blob:",
    'media-src data: blob:',
    `connect-src 'self' ${rpcOrigins(env).join(' ')}`,
    'frame-src blob: about: data:',
    ...(meta ? [] : ["frame-ancestors 'none'"]),
    "base-uri 'none'",
    "form-action 'none'",
    "object-src 'none'",
  ].join('; ');
}

/** @returns {Array<{ key: string, value: string }>} */
export function securityHeaders({ dev = false, env = process.env } = {}) {
  return [
    { key: 'Content-Security-Policy', value: contentSecurityPolicy({ dev, env }) },
    { key: 'X-Content-Type-Options', value: 'nosniff' },
    { key: 'Referrer-Policy', value: 'no-referrer' },
    { key: 'X-Frame-Options', value: 'DENY' },
    { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=(), usb=()' },
    { key: 'Cache-Control', value: 'no-store' },
  ];
}

/** Netlify / Cloudflare Pages `_headers` format: applies every header to every path. */
export function headersFile(env = process.env) {
  return ['/*', ...securityHeaders({ env }).map((h) => `  ${h.key}: ${h.value}`), ''].join('\n');
}
