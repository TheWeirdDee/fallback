import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { EnvironmentBanner, Logo } from '@fallback/ui';
import { publicConfig } from '@/lib/server-session';

export const dynamic = 'force-dynamic';

/** Sign-in is an entry point to the operator area, not the product's front door: it links back to the public site. */
export default function LoginLayout({ children }: { children: React.ReactNode }) {
  const cfg = publicConfig();
  return (
    <>
      <EnvironmentBanner environment={cfg.environment} label="Fork test environment · not X Layer mainnet" />
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="inline-flex min-h-11 items-center text-ink no-underline" aria-label="Fallback home">
            <Logo className="text-lg" />
          </Link>
          <Link href="/" className="inline-flex min-h-11 items-center gap-2 text-[0.9375rem] font-medium">
            <ArrowLeft aria-hidden className="size-4" /> Back to the product page
          </Link>
        </div>
      </header>
      <main id="main" tabIndex={-1} className="mx-auto w-full max-w-6xl px-4 py-12 outline-none sm:px-6 sm:py-20">
        {children}
      </main>
    </>
  );
}
