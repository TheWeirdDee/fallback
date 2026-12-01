'use client';
import * as React from 'react';
import { useRouter } from 'next/navigation';
import { LogOut } from 'lucide-react';
import { Button } from '@fallback/ui';

export function SessionControl({ operator, configured }: { operator: string | null; configured: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = React.useState(false);
  if (!operator) return configured ? null : <span className="text-sm text-muted">Operator not configured</span>;
  async function signOut() {
    setBusy(true);
    try {
      await fetch('/api/auth/logout', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' });
    } finally {
      setBusy(false);
      router.push('/login');
      router.refresh();
    }
  }
  return (
    <div className="flex items-center gap-2">
      <span className="hidden max-w-40 truncate text-sm text-muted sm:inline mono" title={operator} aria-label={`Signed in as ${operator}`}>
        {operator.slice(0, 6)}…{operator.slice(-4)}
      </span>
      <Button variant="secondary" size="sm" loading={busy} onClick={signOut} aria-label="Sign out" className="min-w-11">
        <LogOut aria-hidden className="size-4" />
        <span className="hidden sm:inline">Sign out</span>
      </Button>
    </div>
  );
}
