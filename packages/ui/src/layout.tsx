import * as React from 'react';
import { ChevronDown, FlaskConical } from 'lucide-react';
import { cn } from './cn.ts';

export function Card({ className, children, as: As = 'section', ...rest }: React.HTMLAttributes<HTMLElement> & { as?: 'section' | 'div' | 'article' }) {
  return (
    <As className={cn('rounded-lg border border-line bg-surface text-ink', className)} {...rest}>
      {children}
    </As>
  );
}
export function CardHeader({ title, description, actions, level = 2, id }: { title: React.ReactNode; description?: React.ReactNode; actions?: React.ReactNode; level?: 2 | 3; id?: string }) {
  const H = level === 2 ? 'h2' : 'h3';
  return (
    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line px-5 py-4">
      <div className="min-w-0">
        <H id={id} className={cn('font-semibold text-ink', level === 2 ? 'text-lg' : 'text-base')}>
          {title}
        </H>
        {description ? <p className="mt-1 max-w-prose text-sm text-muted">{description}</p> : null}
      </div>
      {actions}
    </div>
  );
}
export const CardBody = ({ className, ...p }: React.HTMLAttributes<HTMLDivElement>) => <div className={cn('px-5 py-4', className)} {...p} />;

/** Native <details>: keyboard + screen-reader behaviour for free, no custom ARIA to get wrong. */
export function Disclosure({ summary, children, defaultOpen, className }: { summary: React.ReactNode; children: React.ReactNode; defaultOpen?: boolean; className?: string }) {
  return (
    <details open={defaultOpen} className={cn('group rounded-lg border border-line bg-surface text-ink', className)}>
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 rounded-lg px-4 py-2 text-sm font-medium text-ink marker:content-none [&::-webkit-details-marker]:hidden">
        <span>{summary}</span>
        <ChevronDown aria-hidden className="size-4 shrink-0 text-muted transition-transform group-open:rotate-180 motion-reduce:transition-none" />
      </summary>
      <div className="border-t border-line px-4 py-4">{children}</div>
    </details>
  );
}

/** Persistent label for every test/fork environment so a test result is never mistaken for mainnet. */
export function EnvironmentBanner({ environment, label }: { environment: 'mainnet' | 'fork'; label: string }) {
  if (environment === 'mainnet') return null;
  return (
    <div role="note" className="border-b border-warning-line bg-warning-bg px-4 py-2 text-sm text-warning" data-testid="env-banner">
      <p className="mx-auto flex max-w-6xl items-center gap-2 font-medium">
        <FlaskConical aria-hidden className="size-4 shrink-0" />
        {label}. Transactions and results here are not on X Layer mainnet.
      </p>
    </div>
  );
}

export function PageHeader({ title, description, actions, eyebrow }: { title: React.ReactNode; description?: React.ReactNode; actions?: React.ReactNode; eyebrow?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        {eyebrow ? <p className="mb-1 text-sm font-medium text-muted">{eyebrow}</p> : null}
        <h1 className="text-2xl font-semibold leading-tight sm:text-3xl">{title}</h1>
        {description ? <p className="mt-2 max-w-prose text-base text-muted">{description}</p> : null}
      </div>
      {actions}
    </div>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-2 font-semibold tracking-tight', className)}>
      <svg aria-hidden viewBox="0 0 24 24" className="size-6 text-primary" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="3" width="18" height="7" rx="2" />
        <rect x="3" y="14" width="18" height="7" rx="2" strokeDasharray="3 3" />
        <path d="M12 10v4" />
      </svg>
      <span>Fallback</span>
    </span>
  );
}
