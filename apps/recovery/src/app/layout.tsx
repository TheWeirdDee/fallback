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

// Public origin of this portal, for absolute share-preview URLs. Optional: without it, previews fall back to relative paths.
const RECOVERY_URL = process.env.NEXT_PUBLIC_RECOVERY_URL?.trim() || null;

export const metadata: Metadata = {
  ...(RECOVERY_URL ? { metadataBase: new URL(RECOVERY_URL) } : {}),
  applicationName: 'Fallback recovery portal',
  title: { default: 'Recovery portal · Fallback', template: '%s · Fallback recovery' },
  // Generic on purpose: a recovery link's release details live in the URL fragment, which no unfurler sees.
  openGraph: { type: 'website', siteName: 'Fallback', title: 'Fallback recovery portal', description: 'Open a recovery link. Your browser checks every file against X Layer before showing it.' },
  twitter: { card: 'summary_large_image', title: 'Fallback recovery portal', description: 'Open a recovery link. Your browser checks every file against X Layer before showing it.' },
  description: 'Open a separately retrievable copy of a website release and see exactly what was checked.',
  robots: { index: false, follow: false },
  referrer: 'no-referrer',
};
export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#05080c' };

/** Visitor layout: no navigation, no account, no operator controls, no wallet prompt. */
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="theme-dark">
      {META_CSP ? (
        <head>
          <meta httpEquiv="Content-Security-Policy" content={META_CSP} />
        </head>
      ) : null}
      <body className="flex min-h-dvh flex-col bg-void">
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-surface focus:px-4 focus:py-3 focus:shadow-pop">
          Skip to main content
        </a>
        <EnvironmentBanner environment={RECOVERY_ENV} label="Fork test environment · not X Layer mainnet" />
        <header className="on-night border-b border-hair bg-void text-on-night">
          <div className="mx-auto flex h-[4.25rem] w-full max-w-6xl items-center justify-between gap-3 px-5 sm:px-8">
            <div className="flex items-center gap-3">
              <Logo className="font-display text-xl text-on-night [&_svg]:text-accent-night" />
              <span className="hidden rounded-full border border-hair-strong px-2.5 py-1 font-mono text-[0.75rem] uppercase tracking-[0.16em] text-on-night-muted sm:inline-block">
                Recovery portal
              </span>
            </div>
            {PRODUCT_URL ? (
              <a href={PRODUCT_URL} rel="noopener noreferrer" className="inline-flex min-h-11 items-center text-[0.95rem] font-medium text-accent-night no-underline hover:underline">
                What is Fallback?
              </a>
            ) : null}
          </div>
        </header>
        <main id="main" tabIndex={-1} className="on-night flex-1 bg-void text-on-night outline-none">
          {children}
        </main>
        <footer className="on-night border-t border-hair bg-void text-on-night-muted">
          <div className="mx-auto w-full max-w-6xl space-y-3 px-5 py-10 text-sm sm:px-8">
            <p className="max-w-2xl leading-relaxed">
              This page needs no account, wallet or cookies. It reads files from X Layer in your browser and compares them with a release the publisher approved. It cannot tell you that the code is
              free of bugs or malicious logic.
            </p>
            {PRODUCT_URL ? (
              <p className="flex flex-wrap gap-x-4 gap-y-1">
                <a className="text-on-night-muted no-underline hover:text-on-night hover:underline" href={PRODUCT_URL}>
                  About Fallback
                </a>
                <a className="text-on-night-muted no-underline hover:text-on-night hover:underline" href={`${PRODUCT_URL}/disclosures`}>
                  Limits and disclosures
                </a>
                <a className="text-on-night-muted no-underline hover:text-on-night hover:underline" href={`${PRODUCT_URL}/privacy`}>
                  Privacy
                </a>
              </p>
            ) : null}
          </div>
        </footer>
      </body>
    </html>
  );
}
