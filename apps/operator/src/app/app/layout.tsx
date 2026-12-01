import type { Metadata } from 'next';
import { EnvironmentBanner } from '@fallback/ui';
import { AppHeader } from '@/components/AppHeader';
import { getSessionInfo, publicConfig, requireOperatorPage } from '@/lib/server-session';

export const metadata: Metadata = { robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';

/** The operator area (/app/...): authenticated, with its own chrome. Public pages and the recovery portal never share it. */
export default async function OperatorAreaLayout({ children }: { children: React.ReactNode }) {
  await requireOperatorPage();
  const cfg = publicConfig();
  const session = await getSessionInfo();
  return (
    <>
      <EnvironmentBanner environment={cfg.environment} label="Fork test environment · not X Layer mainnet" />
      <AppHeader operator={session?.address ?? null} operatorConfigured={cfg.operatorConfigured} />
      {session?.preview ? (
        <div className="border-b border-line bg-night text-on-night" role="note" data-testid="preview-banner">
          <p className="mx-auto max-w-6xl px-4 py-2 text-sm sm:px-6">
            <strong className="font-semibold">Developer preview session.</strong> This is a look at the pages only. It is not a wallet sign-in, so publishing, verifying and approving are disabled.
          </p>
        </div>
      ) : null}
      <main id="main" tabIndex={-1} className="mx-auto w-full max-w-6xl px-4 py-8 outline-none sm:px-6 sm:py-10">
        {children}
      </main>
      <footer className="mx-auto max-w-6xl border-t border-line px-4 py-6 text-sm text-muted sm:px-6">
        <p className="max-w-prose">
          Fallback verifies that files retrieved from X Layer match a release your team approved. It is not a security audit and cannot show that a release is free of bugs or malicious code.
        </p>
      </footer>
    </>
  );
}
