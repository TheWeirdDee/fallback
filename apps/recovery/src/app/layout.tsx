import type { Metadata, Viewport } from 'next';
import '@fontsource-variable/bricolage-grotesque';
import '@fontsource-variable/instrument-sans';
import '@fontsource-variable/jetbrains-mono';
import { EnvironmentBanner, Logo } from '@fallback/ui';
import { PRODUCT_URL, RECOVERY_ENV } from '@/lib/config';
import { contentSecurityPolicy } from '../../security-headers.mjs';

// In the static export the host may not send headers, so the page carries its CSP too (frame-ancestors is header-only).
const META_CSP = process.env.FALLBACK_STATIC_EXPORT === '1' ? contentSecurityPolicy({ meta: true }) : null;
import './globals.css';

export const metadata: Metadata = {
  title: { default: 'Recovery page — Fallback', template: '%s · Fallback recovery' },
  description: 'Open a separately retrievable copy of a website release and see exactly what was checked.',
  robots: { index: false, follow: false },
  referrer: 'no-referrer',
};
export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#0b1522' };

/** Visitor layout: no navigation, no account, no operator controls, no wallet prompt. */
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      {META_CSP ? (
        <head>
          <meta httpEquiv="Content-Security-Policy" content={META_CSP} />
        </head>
      ) : null}
      <body>
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-surface focus:px-4 focus:py-3 focus:shadow-pop">
          Skip to main content
        </a>
        <EnvironmentBanner environment={RECOVERY_ENV} label="Fork test environment · not X Layer mainnet" />
        <header className="border-b border-line bg-surface">
          <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-3 px-4 sm:px-6">
            <div className="flex items-center gap-3">
              <Logo className="text-lg" />
              <span className="hidden h-5 w-px bg-line sm:block" aria-hidden />
              <p className="hidden text-[0.9375rem] font-medium text-muted sm:block">Recovery page</p>
            </div>
            {PRODUCT_URL ? (
              <a href={PRODUCT_URL} rel="noopener noreferrer" className="inline-flex min-h-11 items-center text-[0.9375rem] font-medium">
                What is Fallback?
              </a>
            ) : null}
          </div>
        </header>
        <main id="main" tabIndex={-1} className="outline-none">
          {children}
        </main>
        <footer className="border-t border-line bg-surface">
          <div className="mx-auto max-w-5xl space-y-2 px-4 py-8 text-sm text-muted sm:px-6">
            <p className="max-w-prose">
              This page needs no account, wallet or cookies. It reads files from the blockchain in your browser and compares them with a release the publisher approved. It cannot tell you that the
              code is free of bugs or malicious logic.
            </p>
            {PRODUCT_URL ? (
              <p>
                <a href={PRODUCT_URL}>About Fallback</a> · <a href={`${PRODUCT_URL}/disclosures`}>Limits and disclosures</a> · <a href={`${PRODUCT_URL}/privacy`}>Privacy</a>
              </p>
            ) : null}
          </div>
        </footer>
      </body>
    </html>
  );
}
