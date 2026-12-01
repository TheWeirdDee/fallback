import type { Metadata, Viewport } from 'next';
import '@fontsource-variable/bricolage-grotesque';
import '@fontsource-variable/instrument-sans';
import '@fontsource-variable/jetbrains-mono';
import './globals.css';
import { SITE_URL } from '@/lib/seo';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  applicationName: 'Fallback',
  title: { default: 'Fallback: a second way in for your website, verified on X Layer', template: '%s · Fallback' },
  description:
    'Fallback publishes the release of your static website you approved to X Layer through TapeOut DeWEB, re-reads it independently, and gives you a recovery link to share before anything breaks.',
  openGraph: { type: 'website', siteName: 'Fallback', locale: 'en' },
  twitter: { card: 'summary_large_image' },
};
export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#05080c' };

/**
 * Runs before first paint. Turns on the motion layer only for visitors who have not asked for reduced motion, so content is
 * never hidden for them, and never hidden without JavaScript. If the animation code has not reported in after 2.5 s
 * (slow or failed load), the watchdog removes the hold so nothing stays invisible.
 */
const MOTION_BOOT = `(function(){try{var d=document.documentElement;if(!window.matchMedia||window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;d.setAttribute('data-motion','on');setTimeout(function(){if(!d.hasAttribute('data-motion-ready'))d.removeAttribute('data-motion')},2500)}catch(e){}})();`;

/** Root: fonts, the motion boot flag and the skip link only. Each area (public site, sign-in, operator app) supplies its own chrome. */
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="theme-dark" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: MOTION_BOOT }} />
      </head>
      <body>
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-md focus:bg-surface focus:px-4 focus:py-3 focus:shadow-pop">
          Skip to main content
        </a>
        {children}
      </body>
    </html>
  );
}
