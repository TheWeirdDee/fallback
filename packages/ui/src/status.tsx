import * as React from 'react';
import { AlertTriangle, Archive, CheckCircle2, CircleHelp, FlaskConical, Info, LinkIcon, Loader2, ShieldQuestion, WifiOff, XCircle } from 'lucide-react';
import { cn } from './cn.ts';

export type Tone = 'success' | 'warning' | 'danger' | 'info' | 'neutral';
export type IconKey = 'check-circle' | 'alert-triangle' | 'x-circle' | 'help-circle' | 'loader' | 'wifi-off' | 'shield-question' | 'archive' | 'link-off' | 'flask' | 'info';

const ICONS: Record<IconKey, React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }>> = {
  'check-circle': CheckCircle2,
  'alert-triangle': AlertTriangle,
  'x-circle': XCircle,
  'help-circle': CircleHelp,
  loader: Loader2,
  'wifi-off': WifiOff,
  'shield-question': ShieldQuestion,
  archive: Archive,
  'link-off': LinkIcon,
  flask: FlaskConical,
  info: Info,
};

export const TONE_CLASSES: Record<Tone, { box: string; text: string; solid: string }> = {
  success: { box: 'border-success-line bg-success-bg text-success', text: 'text-success', solid: 'bg-success-line' },
  warning: { box: 'border-warning-line bg-warning-bg text-warning', text: 'text-warning', solid: 'bg-warning-line' },
  danger: { box: 'border-danger-line bg-danger-bg text-danger', text: 'text-danger', solid: 'bg-danger-line' },
  info: { box: 'border-info-line bg-info-bg text-info', text: 'text-info', solid: 'bg-info-line' },
  neutral: { box: 'border-control bg-raised text-ink', text: 'text-muted', solid: 'bg-control' },
};

export function StatusIcon({ icon, className, spin }: { icon: IconKey; className?: string; spin?: boolean }) {
  const I = ICONS[icon];
  return <I aria-hidden className={cn('size-5 shrink-0', spin && icon === 'loader' && 'animate-spin-slow', className)} />;
}

/** Status is always icon + words + colour: never colour alone (WCAG 1.4.1). */
export function StatusBadge({ tone, icon, children, className }: { tone: Tone; icon: IconKey; children: React.ReactNode; className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-sm font-medium', TONE_CLASSES[tone].box, className)}>
      <StatusIcon icon={icon} className="size-4" spin />
      <span>{children}</span>
    </span>
  );
}

export function Callout({
  tone,
  icon,
  title,
  children,
  className,
  role,
}: {
  tone: Tone;
  icon?: IconKey;
  title: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
  role?: 'alert' | 'status' | 'note';
}) {
  const defaultIcon: IconKey = tone === 'success' ? 'check-circle' : tone === 'danger' ? 'x-circle' : tone === 'warning' ? 'alert-triangle' : 'info';
  return (
    <div role={role === 'note' ? undefined : role} className={cn('flex gap-3 rounded-lg border p-4', TONE_CLASSES[tone].box, className)}>
      <StatusIcon icon={icon ?? defaultIcon} className="mt-0.5" />
      <div className="min-w-0 space-y-1">
        <p className="font-semibold leading-snug">{title}</p>
        {children ? <div className="text-sm leading-relaxed text-ink">{children}</div> : null}
      </div>
    </div>
  );
}
