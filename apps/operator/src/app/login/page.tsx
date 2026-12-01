import Link from 'next/link';
import { redirect } from 'next/navigation';
import { CheckCircle2, Link2 } from 'lucide-react';
import { LoginPanel } from '@/components/LoginPanel';
import { getOperator, publicConfig } from '@/lib/server-session';

export const metadata = { title: 'Operator sign-in', robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';

export default async function LoginPage() {
  if (await getOperator()) redirect('/app');
  const cfg = publicConfig();
  return (
    <div className="grid items-start gap-10 lg:grid-cols-[1.1fr_1fr] lg:gap-16">
      <div>
        <p className="text-sm font-semibold uppercase tracking-wider text-primary">For the team that publishes</p>
        <h1 className="mt-3 text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">Operator sign-in</h1>
        <p className="mt-5 max-w-xl text-lg leading-relaxed text-muted">
          Sign in with your operator wallet to publish a release, check it independently, approve it, and get the recovery link to share.
        </p>
        <ul className="mt-8 space-y-4 text-[1.0625rem] leading-relaxed">
          {[
            'Signing in is a signature, not a transaction. It sends no funds and approves nothing.',
            'Your keys stay in your wallet. Fallback never asks for or stores them.',
            'Only the wallet configured as the operator for this instance can sign in.',
          ].map((t) => (
            <li key={t} className="flex gap-3">
              <CheckCircle2 aria-hidden className="mt-1 size-5 shrink-0 text-primary" />
              <span className="text-muted">{t}</span>
            </li>
          ))}
        </ul>
        <div className="mt-10 rounded-2xl border border-line bg-surface p-6">
          <h2 className="flex items-center gap-2 text-lg font-semibold">
            <Link2 aria-hidden className="size-5 text-primary" /> Here to open a recovery link?
          </h2>
          <p className="mt-2 text-[1.0625rem] leading-relaxed text-muted">
            Visitors don’t sign in anywhere. Open the link your website’s team gave you on the <a href={cfg.recoveryOrigin}>recovery page</a>, with no account or wallet.
          </p>
        </div>
        <p className="mt-6 text-[0.9375rem] text-muted">
          New to Fallback? Read <Link href="/how-it-works">how it works</Link> or go back to the <Link href="/">product page</Link>.
        </p>
      </div>
      <LoginPanel configured={cfg.operatorConfigured} expected={cfg.operator} devLogin={cfg.devLogin} />
    </div>
  );
}
