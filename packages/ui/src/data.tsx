'use client';
import * as React from 'react';
import { Check, Copy } from 'lucide-react';
import { cn } from './cn.ts';

/** Long hashes/addresses: wraps (never overflows), shows the full value, copies reliably, announces the copy. */
export function CopyValue({ value, label, className, short = false }: { value: string; label: string; className?: string; short?: boolean }) {
  const [copied, setCopied] = React.useState(false);
  const timer = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  React.useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );
  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = value;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand('copy');
      } finally {
        document.body.removeChild(ta);
      }
    }
    setCopied(true);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), 2000);
  }
  const display = short && value.length > 22 ? `${value.slice(0, 10)}…${value.slice(-8)}` : value;
  return (
    <span className={cn('inline-flex max-w-full items-start gap-1.5', className)}>
      <code className="mono min-w-0 break-all text-[0.8125rem] leading-5" title={value} data-full-value={value}>
        {display}
      </code>
      <button
        type="button"
        onClick={copy}
        className="inline-flex min-h-8 min-w-8 shrink-0 items-center justify-center rounded-md border border-transparent text-link hover:bg-raised"
        aria-label={`Copy ${label}`}
      >
        {copied ? <Check aria-hidden className="size-4" /> : <Copy aria-hidden className="size-4" />}
      </button>
      <span role="status" className="sr-only">
        {copied ? `${label} copied` : ''}
      </span>
    </span>
  );
}

export function KeyValue({ items, className }: { items: Array<{ label: React.ReactNode; value: React.ReactNode; hint?: React.ReactNode }>; className?: string }) {
  return (
    <dl className={cn('grid gap-x-6 gap-y-3 sm:grid-cols-[minmax(10rem,14rem)_1fr]', className)}>
      {items.map((it, i) => (
        <React.Fragment key={i}>
          <dt className="text-sm text-muted">{it.label}</dt>
          <dd className="min-w-0 text-sm text-ink">
            {it.value}
            {it.hint ? <span className="mt-0.5 block text-xs text-muted">{it.hint}</span> : null}
          </dd>
        </React.Fragment>
      ))}
    </dl>
  );
}

/** Marks where a fact came from: supplied by the operator vs independently observed on chain. */
export function Provenance({ kind }: { kind: 'supplied' | 'observed' | 'derived' }) {
  const map = { supplied: 'Operator-supplied', observed: 'Observed on chain', derived: 'Computed here' } as const;
  return (
    <span
      className={cn(
        'ml-2 rounded border px-1.5 py-px text-[0.6875rem] font-medium uppercase tracking-wide',
        kind === 'observed' ? 'border-info-line bg-info-bg text-info' : 'border-control bg-raised text-muted',
      )}
    >
      {map[kind]}
    </span>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={cn('animate-pulse rounded-md bg-raised motion-reduce:animate-none', className)} />;
}

/** Polite live region for async status. Content changes are announced to assistive technology. */
export function LiveRegion({ children, assertive = false, className }: { children?: React.ReactNode; assertive?: boolean; className?: string }) {
  return (
    <div role={assertive ? 'alert' : 'status'} aria-live={assertive ? 'assertive' : 'polite'} aria-atomic="true" className={className}>
      {children}
    </div>
  );
}
