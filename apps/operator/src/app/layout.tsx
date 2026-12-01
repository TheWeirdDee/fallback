import type { Metadata, Viewport } from 'next';
import { GeistSans } from 'geist/font/sans';
import { GeistMono } from 'geist/font/mono';
import './globals.css';

export const metadata: Metadata = {
  title: { default: 'Fallback: a verified copy of your website that still opens when your site does not', template: '%s · Fallback' },
  description:
    'Fallback publishes the version of your static website you approved to a public blockchain, checks it independently, and gives you a recovery link to share in advance. If your site goes down or serves the wrong files, your users have somewhere to go.',
};
export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#0b1522' };

/** Root: fonts and the skip link only. Each area (public site, sign-in, operator app) supplies its own chrome. */
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${GeistSans.variable} ${GeistMono.variable}`}>
      <body>
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-md focus:bg-surface focus:px-4 focus:py-3 focus:shadow-pop">
          Skip to main content
        </a>
        {children}
      </body>
    </html>
  );
}
