import * as React from 'react';
import { AlertTriangle, Check } from 'lucide-react';
import { cn } from './cn.ts';

export type StepState = 'complete' | 'current' | 'upcoming' | 'blocked';
export interface StepDef {
  key: string;
  label: string;
  state: StepState;
  note?: string;
}

/** Ordered list; the current step carries aria-current="step". State is conveyed by icon + text, not colour alone. */
export function Stepper({ steps, label = 'Release progress' }: { steps: StepDef[]; label?: string }) {
  return (
    <nav aria-label={label}>
      <ol className="grid gap-2 sm:grid-cols-3 lg:grid-cols-6">
        {steps.map((s, i) => (
          <li
            key={s.key}
            aria-current={s.state === 'current' ? 'step' : undefined}
            className={cn(
              'flex items-start gap-3 rounded-lg border px-3 py-2.5',
              s.state === 'current' ? 'border-primary bg-surface' : 'border-line bg-surface',
              s.state === 'blocked' && 'border-warning-line bg-warning-bg',
            )}
          >
            <span
              aria-hidden
              className={cn(
                'mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full border text-xs font-semibold tnum',
                s.state === 'complete' && 'border-success-line bg-success-bg text-success',
                s.state === 'current' && 'border-primary bg-primary text-surface',
                s.state === 'upcoming' && 'border-control text-muted',
                s.state === 'blocked' && 'border-warning-line text-warning',
              )}
            >
              {s.state === 'complete' ? <Check className="size-4" /> : s.state === 'blocked' ? <AlertTriangle className="size-3.5" /> : i + 1}
            </span>
            <span className="min-w-0 text-sm">
              <span className={cn('block font-medium leading-snug', s.state === 'upcoming' ? 'text-muted' : 'text-ink')}>{s.label}</span>
              <span className="block text-xs text-muted">
                {s.state === 'complete' ? 'Done' : s.state === 'current' ? 'In progress' : s.state === 'blocked' ? 'Needs attention' : 'Not started'}
                {s.note ? ` · ${s.note}` : ''}
              </span>
            </span>
          </li>
        ))}
      </ol>
    </nav>
  );
}
