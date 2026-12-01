import { SiteFooter } from '@/components/site/SiteFooter';
import { SiteHeader } from '@/components/site/SiteHeader';
import { SiteMotion } from '@/components/site/motion/SiteMotion';
import { publicConfig } from '@/lib/server-session';

/** Public product pages: no sign-in, no wallet, no operator chrome. The test-chain note lives in the footer, not over the page. */
export default function SiteLayout({ children }: { children: React.ReactNode }) {
  const cfg = publicConfig();
  return (
    <>
      <SiteHeader recoveryOrigin={cfg.recoveryOrigin} />
      <main id="main" tabIndex={-1} className="bg-void outline-none">
        {children}
      </main>
      <SiteFooter recoveryOrigin={cfg.recoveryOrigin} environment={cfg.environment} />
      <SiteMotion />
    </>
  );
}
