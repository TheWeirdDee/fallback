'use client';
import * as React from 'react';
import { useRouter } from 'next/navigation';
import { Wallet } from 'lucide-react';
import { Button, Callout, LiveRegion } from '@fallback/ui';
import { connect, personalSign, WalletError } from '@/lib/wallet';

export function LoginPanel({ configured, expected, devLogin = false }: { configured: boolean; expected: string | null; devLogin?: boolean }) {
  const router = useRouter();
  const [phase, setPhase] = React.useState<'idle' | 'connecting' | 'signing' | 'verifying'>('idle');
  const [error, setError] = React.useState<string | null>(null);

  async function signIn() {
    setError(null);
    try {
      setPhase('connecting');
      const { address } = await connect();
      if (expected && address.toLowerCase() !== expected.toLowerCase())
        throw new WalletError('FAILED', `The connected wallet (${address.slice(0, 6)}…${address.slice(-4)}) is not the configured operator. Switch accounts in your wallet and try again.`);
      const n = await fetch('/api/auth/nonce', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' });
      if (!n.ok) throw new Error('Could not start sign-in. Try again.');
      const { nonce, message } = (await n.json()) as { nonce: string; message: string };
      setPhase('signing');
      const signature = await personalSign(message, address);
      setPhase('verifying');
      const r = await fetch('/api/auth/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ nonce, signature }) });
      const body = (await r.json()) as { error?: { message: string } };
      if (!r.ok) throw new Error(body.error?.message ?? 'Sign-in failed.');
      router.push('/app');
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Sign-in failed.');
      setPhase('idle');
    }
  }

  async function preview() {
    setError(null);
    setPhase('verifying');
    try {
      const r = await fetch('/api/auth/dev-login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' });
      if (!r.ok) throw new Error('Preview sign-in is not available.');
      router.push('/app');
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Preview sign-in failed.');
      setPhase('idle');
    }
  }

  if (!configured) {
    return (
      <Callout tone="warning" role="alert" title="No operator wallet is configured">
        <p>
          Set <code className="mono">FALLBACK_OPERATOR_ADDRESS</code> to the wallet address that will publish and approve releases, then restart the server. See RUNBOOK.md.
        </p>
      </Callout>
    );
  }
  const label = { idle: 'Connect wallet and sign in', connecting: 'Waiting for your wallet…', signing: 'Confirm the signature in your wallet…', verifying: 'Verifying signature…' }[phase];
  return (
    <div className="space-y-5 rounded-2xl border border-line bg-surface p-6 shadow-sm sm:p-8">
      <h2 className="text-xl font-semibold">Sign in with your wallet</h2>
      <Button size="lg" onClick={signIn} loading={phase !== 'idle'} className="w-full sm:w-auto">
        <Wallet aria-hidden className="size-5" />
        {label}
      </Button>
      <LiveRegion>{phase !== 'idle' ? label : ''}</LiveRegion>
      {devLogin ? (
        <div className="rounded-xl border-2 border-dashed border-warning-line bg-warning-bg p-4 text-sm text-ink" data-testid="dev-preview-box">
          <p className="inline-block rounded bg-warning px-2 py-0.5 text-xs font-semibold uppercase tracking-wide text-surface">Development only</p>
          <p className="mt-2 font-medium text-warning">Look at the pages without a wallet</p>
          <p className="mt-1">
            This is <strong>not a sign-in</strong>. A preview session cannot publish, verify or approve anything, and this button does not exist in production builds.
          </p>
          <Button variant="secondary" className="mt-3" onClick={preview} disabled={phase !== 'idle'}>
            Open the dashboard (preview only)
          </Button>
        </div>
      ) : null}
      {error ? (
        <Callout tone="danger" role="alert" title="Could not sign in">
          {error}
        </Callout>
      ) : null}
      <p className="max-w-prose text-sm text-muted">Signing in proves you control the operator wallet. It sends no transaction, spends no funds, and does not approve any release.</p>
    </div>
  );
}
