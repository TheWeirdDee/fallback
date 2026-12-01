import Link from 'next/link';
import { FlaskConical } from 'lucide-react';
import { Logo } from '@fallback/ui';

const col = 'space-y-2 text-[0.9375rem]';
const link = 'inline-flex min-h-8 items-center text-on-night-muted no-underline underline-offset-4 hover:text-on-night hover:underline';

export function SiteFooter({ recoveryOrigin, environment }: { recoveryOrigin: string; environment: 'mainnet' | 'fork' }) {
  return (
    <footer className="on-night border-t border-hair bg-void text-on-night">
      <div className="mx-auto grid w-full max-w-7xl grid-cols-1 gap-10 px-5 py-16 sm:px-8 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div className="space-y-4">
          <Logo className="font-display text-xl text-on-night [&_svg]:text-accent-night" />
          <p className="max-w-xs text-[0.9375rem] leading-relaxed text-on-night-muted">A verified copy of your static website that still opens when your site doesn’t.</p>
        </div>
        <nav aria-label="Product links">
          <h2 className="mb-4 font-mono text-[0.75rem] font-medium uppercase tracking-[0.18em] text-dim">Product</h2>
          <ul className={col}>
            <li>
              <Link className={link} href="/#problem">
                The problem
              </Link>
            </li>
            <li>
              <Link className={link} href="/#ecosystem">
                Built on TapeOut
              </Link>
            </li>
            <li>
              <Link className={link} href="/#pricing">
                Pricing
              </Link>
            </li>
            <li>
              <Link className={link} href="/#how-it-works">
                How it works
              </Link>
            </li>
            <li>
              <Link className={link} href="/#use-cases">
                Use cases
              </Link>
            </li>
            <li>
              <Link className={link} href="/#limits">
                What it can’t do
              </Link>
            </li>
          </ul>
        </nav>
        <nav aria-label="Use Fallback">
          <h2 className="mb-4 font-mono text-[0.75rem] font-medium uppercase tracking-[0.18em] text-dim">Use it</h2>
          <ul className={col}>
            <li>
              <Link className={link} href="/#get-started">
                Get started
              </Link>
            </li>
            <li>
              <Link className={link} href="/login">
                Operator sign-in
              </Link>
            </li>
            <li>
              <a className={link} href={recoveryOrigin}>
                Open a recovery link
              </a>
            </li>
            <li>
              <Link className={link} href="/how-it-works">
                The full explanation
              </Link>
            </li>
          </ul>
        </nav>
        <nav aria-label="Disclosures">
          <h2 className="mb-4 font-mono text-[0.75rem] font-medium uppercase tracking-[0.18em] text-dim">Disclosures</h2>
          <ul className={col}>
            <li>
              <Link className={link} href="/disclosures">
                Limits and disclosures
              </Link>
            </li>
            <li>
              <Link className={link} href="/privacy">
                Privacy
              </Link>
            </li>
          </ul>
        </nav>
      </div>
      <div className="border-t border-hair">
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-3 px-5 py-7 text-sm text-on-night-muted sm:px-8 md:flex-row md:items-start md:justify-between">
          <p className="max-w-2xl">
            Fallback is pre-release software. It is not a security audit, does not guarantee recovery, and a matching result does not mean code is free of bugs or malicious logic. No terms of service
            have been published; see{' '}
            <Link href="/disclosures" className="text-on-night underline underline-offset-4">
              limits and disclosures
            </Link>
            .
          </p>
          {environment === 'fork' ? (
            <p className="flex items-start gap-2 md:max-w-xs" data-testid="footer-env">
              <FlaskConical aria-hidden className="mt-0.5 size-4 shrink-0 text-accent-night" />
              <span>This instance is connected to a local test chain, not X Layer mainnet.</span>
            </p>
          ) : null}
        </div>
      </div>
    </footer>
  );
}
